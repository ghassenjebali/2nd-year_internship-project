/*
******************************************************************************
Project:      OWA EPANET
Version:      2.2
Module:       qualroute.c
Description:  computes water quality transport over a single time step
Authors:      see AUTHORS
Copyright:    see AUTHORS
License:      see LICENSE
Last Updated: 05/15/2019
******************************************************************************
*/

import {Project,Network, Hydraul , Quality, Padjlist, NodeType, Pseg, QualType, FlowDirection, LinkType, MixType} from './types.h/index';
import {reactpipes,reacttanks,mixtank} from './qualreact';
import {findsourcequal} from './quality';
// Macro to compute the volume of a link
#define LINKVOL(k) (0.785398 * net->Link[(k)].Len * SQR(net->Link[(k)].Diam))

// Macro to get link flow compatible with flow saved to hydraulics file
#define LINKFLOW(k) ((hyd->LinkStatus[k] <= CLOSED) ? 0.0 : hyd->LinkFlow[k])

// Exported functions
type sortnodes = (pr: Project) => number;
type transport = (pr: Project, tstep: number) => void;
type initsegs = (pr: Project) => void;
type reversesegs = (pr: Project, arg1: number) => void;
type addseg = (pr: Project, k: number, v: number, c: number) => void;
type findsourcequal = (pr: Project, arg1: number, arg2: number, arg3: number) => number;
type reactpipes = (pr: Project, arg1: number) => void;
type reacttanks = (pr: Project, arg1: number) => void;
type mixtank = (pr: Project, arg1: number, arg2: number, arg3: number, arg4: number) => number;
type evalnodeoutflow = (pr: Project, k: number, c: number, tstep: number) => void;
type findnodequal = (pr: Project, n: number, volin: number, massin: number, volout: number, tstep: number) => number;
type noflowqual = (pr: Project, n: number) => number;
type updatemassbalance = (pr: Project, n: number, massin: number, volout: number, tstep: number) => void;
type selectnonstacknode = (pr: Project, numsorted: number, indegree: number[]) => number;


const transport = (pr:Project,tstep:number) => {
/*
**--------------------------------------------------------------
**   Input:   tstep = length of current time step
**   Output:  none
**   Purpose: transports constituent mass through the pipe network
**            under a period of constant hydraulic conditions.
**--------------------------------------------------------------
*/
    let net: Network = pr.network;
    let hyd: Hydraul = pr.hydraul;
    let qual: Quality = pr.quality;

    let j: number, k: number, m: number, n: number;
    let volin: number, massin: number, volout: number, nodequal: number;
    let alink: Padjlist;

    // React contents of each pipe and tank
    if (qual.Reactflag)
    {
        reactpipes(pr, tstep);
        reacttanks(pr, tstep);
    }

    // Analyze each node in topological order
    for (j = 1; j <= net.Nnodes; j++)
    {
        // ... index of node to be processed
        n = qual.SortedNodes[j];

        // ... zero out mass & flow volumes for this node
        volin = 0.0;
        massin = 0.0;
        volout = 0.0;

        // ... examine each link with flow into the node
        for (alink = net.Adjlist[n]; alink != null; alink = alink.next)
        {
            // ... k is index of next link incident on node n
            k = alink.link;

            // ... link has flow into node - add it to node's inflow
            //     (m is index of link's downstream node)
            m = net.Link[k].N2;
            if (qual.FlowDir[k] < 0) m = net.Link[k].N1;
            if (m == n)
            {
                evalnodeinflow(pr, k, tstep, volin, massin);
            }

            // ... link has flow out of node - add it to node's outflow
            else volout += Math.abs(LINKFLOW(k));
        }

        // ... if node is a junction, add on any external outflow (e.g., demands)
        if (net.Node[n].Type == NodeType.JUNCTION)
        {
            volout += Math.max(0.0, hyd.NodeDemand[n]);
        }

        // ... convert from outflow rate to volume
        volout *= tstep;

        // ... find the concentration of flow leaving the node
        nodequal = findnodequal(pr, n, volin, massin, volout, tstep);

        // ... examine each link with flow out of the node
        for (alink = net.Adjlist[n]; alink != null; alink = alink.next)
        {
            // ... link k incident on node n has upstream node m equal to n
            k = alink.link;
            m = net.Link[k].N1;
            if (qual.FlowDir[k] < 0) m = net.Link[k].N2;
            if (m == n)
            {
                // ... send flow at new node concen. into link
                evalnodeoutflow(pr, k, nodequal, tstep);
            }
        }
        updatemassbalance(pr, n, massin, volout, tstep);
    }
}

const evalnodeinflow = (pr:Project,k:number,tstep:number,volin:{value:number},massin:{value:number}) => {
/*
**--------------------------------------------------------------
**   Input:   k = link index
**            tstep = quality routing time step
**   Output:  volin = flow volume entering a node
**            massin = constituent mass entering a node
**   Purpose: adds the contribution of a link's outflow volume
**            and constituent mass to the total inflow into its
**            downstream node over a time step.
**--------------------------------------------------------------
*/
    let hyd: Hydraul = pr.hydraul;
    let qual: Quality = pr.quality;

    let q: number, v: number, vseg: number;
    let seg: Pseg;

    // Get flow rate (q) and flow volume (v) through link
    q = LINKFLOW(k);
    v = Math.abs(q) * tstep;

    // Transport flow volume v from link's leading segments into downstream
    // node, removing segments once their full volume is consumed
    while (v > 0.0)
    {
        seg = qual.FirstSeg[k];
        if (!seg) break;

        // ... volume transported from first segment is smaller of
        //     remaining flow volume & segment volume
        vseg = seg.v;
        vseg = Math.min(vseg, v);

        // ... update total volume & mass entering downstream node
        volin.value += vseg;
        massin.value += vseg * seg.c;

        // ... reduce remaining flow volume by amount transported
        v -= vseg;

        // ... if all of segment's volume was transferred
        if (v >= 0.0 && vseg >= seg.v)
        {
            // ... replace this leading segment with the one behind it
            qual.FirstSeg[k] = seg.prev;
            if (qual.FirstSeg[k] == null) qual.LastSeg[k] = null;

            // ... recycle the used up segment
            seg.prev = qual.FreeSeg;
            qual.FreeSeg = seg;
        }

        // ... otherwise just reduce this segment's volume
        else seg.v -= vseg;
    }
}

const findnodequal = (pr:Project,n:number,volin:number,massin:number,volout:number,tstep:number) => {
/*
**--------------------------------------------------------------
**   Input:   n = node index
**            volin = flow volume entering node
**            massin = mass entering node
**            volout = flow volume leaving node
**            tstep = length of current time step
**   Output:  returns water quality in a node's outflow
**   Purpose: computes a node's new quality from its inflow
**            volume and mass, including any source contribution.
**--------------------------------------------------------------
*/
    let net: Network = pr.network;
    let hyd: Hydraul = pr.hydraul;
    let qual: Quality = pr.quality;

    // Node is a junction - update its water quality
    if (net.Node[n].Type == NodeType.JUNCTION)
    {
        // ... dilute inflow with any external negative demand
        volin -= Math.min(0.0, hyd.NodeDemand[n]) * tstep;

        // ... new concen. is mass inflow / volume inflow
        if (volin > 0.0) qual.NodeQual[n] = massin / volin;

        // ... if no inflow adjust quality for reaction in connecting pipes
        else if (qual.Reactflag) qual.NodeQual[n] = noflowqual(pr, n);
    }

    // Node is a tank - use its mixing model to update its quality
    else if (net.Node[n].Type == NodeType.TANK)
    {
        qual.NodeQual[n] = mixtank(pr, n, volin, massin, volout);
    }

    // Add any external quality source onto node's concen.
    qual.SourceQual = 0.0;
    
    // For source tracing analysis find tracer added at source node
    if (qual.Qualflag == QualType.TRACE)
    {
        if (n == qual.TraceNode)
        {
            // ... quality added to network is difference between tracer
            //     concentration (100 mg/L) and current node quality
            if (net.Node[n].Type == NodeType.RESERVOIR) qual.SourceQual = 100.0;
            else qual.SourceQual = Math.max(100.0 - qual.NodeQual[n], 0.0);
            qual.NodeQual[n] = 100.0;
        }
        return qual.NodeQual[n];
    }

    // Find quality contribued by any external chemical source
    else qual.SourceQual = findsourcequal(pr, n, volout, tstep);
    if (qual.SourceQual == 0.0) return qual.NodeQual[n];

    // Combine source quality with node quality
    switch (net.Node[n].Type)
    {
    case NodeType.JUNCTION:
        qual.NodeQual[n] += qual.SourceQual;
        return qual.NodeQual[n];

    case NodeType.TANK:
        return qual.NodeQual[n] + qual.SourceQual;

    case  NodeType.RESERVOIR:
        qual.NodeQual[n] = qual.SourceQual;
        return qual.SourceQual;
    }
    return qual.NodeQual[n];
}

const noflowqual = (pr:Project,n:number) => {
/*
**--------------------------------------------------------------
**   Input:   n = node index
**   Output:  quality for node n
**   Purpose: sets the quality for a junction node that has no
**            inflow to the average of the quality in its
**            adjoining link segments.
**   Note:    this function is only used for reactive substances.
**--------------------------------------------------------------
*/
    let net: Network = pr.network;
    let qual: Quality = pr.quality;

    let k: number, inflow: number, kount: number = 0;
    let c: number = 0.0;
    let dir: FlowDirection;
    let alink: Padjlist;

    // Examine each link incident on the node
    for (alink = net.Adjlist[n]; alink != null; alink = alink.next)
    {
        // ... index of an incident link
        k = alink.link;
        dir = qual.FlowDir[k];

        // Node n is link's downstream node - add quality
        // of link's first segment to average
        if (net.Link[k].N2 == n && dir >= 0) inflow = 1;
        else if (net.Link[k].N1 == n && dir < 0)  inflow = 1;
        else inflow = 0;
        if (inflow == 1 && qual.FirstSeg[k] != null)
        {
            c += qual.FirstSeg[k].c;
            kount++;
        }

        // Node n is link's upstream node - add quality
        // of link's last segment to average
        else if (inflow == 0 && qual.LastSeg[k] != null)
        {
            c += qual.LastSeg[k].c;
            kount++;
        }
    }
    if (kount > 0) c = c / kount;
    return c;
}

const evalnodeoutflow = (pr:Project,k:number,c:number,tstep:number) => {
/*
**--------------------------------------------------------------
**   Input:   k = link index
**            c = quality from upstream node
**            tstep = time step
**   Output:  none
**   Purpose: releases flow volume and mass from the upstream
**            node of a link over a time step.
**--------------------------------------------------------------
*/
    let hyd: Hydraul = pr.hydraul;
    let qual: Quality = pr.quality;

    let v: number;
    let seg: Pseg;

    // Find flow volume (v) released over time step
    v = Math.abs(LINKFLOW(k)) * tstep;
    if (v == 0.0) return;

    // Release flow and mass into upstream end of the link

    // ... case where link has a last (most upstream) segment
    seg = qual.LastSeg[k];
    if (seg)
    {
        // ... if node quality close to segment quality then mix
        //     the nodal outflow volume with the segment's volume
        if (Math.abs(seg.c - c) < qual.Ctol)
        {
            seg.c = (seg.c*seg.v + c*v) / (seg.v + v);
            seg.v += v;
        }

        // ... otherwise add a new segment at upstream end of link
        else addseg(pr, k, v, c);
    }

    // ... link has no segments so add one
    else addseg(pr, k, v, c);
}

const updatemassbalance = (pr:Project,n:number,massin:number,volout:number,tstep:number) => {
/*
**--------------------------------------------------------------
**   Input:   n = node index
**            massin = mass inflow to node
**            volout = outflow volume from node
**   Output:  none
**   Purpose: Adds a node's external mass inflow and outflow
**            over the current time step to the network's
**            overall mass balance.
**--------------------------------------------------------------
*/
    let net: Network = pr.network;
    let hyd: Hydraul = pr.hydraul;
    let qual: Quality = pr.quality;

    let masslost: number = 0.0;
    let massadded: number = 0.0;

    switch (net.Node[n].Type)
    {
        // Junctions lose mass from outflow demand & gain it from source inflow
    case NodeType.JUNCTION:
        masslost = Math.max(0.0, hyd.NodeDemand[n]) * tstep * qual.NodeQual[n];
        massadded = qual.SourceQual * volout;
        break;

        // Reservoirs add mass from quality source if specified or from a fixed
        // initial quality
    case NodeType.RESERVOIR:
        masslost = massin;
        if (qual.SourceQual > 0.0) massadded = qual.SourceQual * volout;
        else                        massadded = qual.NodeQual[n] * volout;
        break;

        // Tanks add mass only from external source inflow
    case NodeType.TANK:
        massadded = qual.SourceQual * volout;
        break;
    }
    qual.MassBalance.outflow += masslost;
    qual.MassBalance.inflow += massadded;
}

const sortnodes = (pr:Project) => {
/*
**--------------------------------------------------------------
**   Input:   none
**   Output:  returns an error code
**   Purpose: topologically sorts nodes from upstream to downstream.
**   Note:    links with negligible flow are ignored since they can
**            create spurious cycles that cause the sort to fail.
**--------------------------------------------------------------
*/
    let net: Network = pr.network;
    let qual: Quality = pr.quality;

    let i: number, j: number, k: number, n: number;
    let indegree: number[] ;
    let stack: number[] ;
    let stacksize: number = 0;
    let numsorted: number = 0;
    let errcode: number = 0;
    let dir: FlowDirection;
    let alink: Padjlist;

    // Allocate an array to count # links with inflow to each node
    // and for a stack to hold nodes waiting to be processed
    indegree = new Array(net.Nnodes + 1).fill(0);
    stack = new Array(net.Nnodes + 1).fill(0);
    if (indegree && stack)
    {
        // Count links with "non-negligible" inflow to each node
        for (k = 1; k <= net.Nlinks; k++)
        {
            dir = qual.FlowDir[k];
            if (dir ==  FlowDirection.POSITIVE) n = net.Link[k].N2;
            else if (dir ==  FlowDirection.NEGATIVE) n = net.Link[k].N1;
            else continue;
            indegree[n]++;
        }

        // Place nodes with no inflow onto a stack
        for (i = 1; i <= net.Nnodes; i++)
        {
            if (indegree[i] == 0)
            {
                stacksize++;
                stack[stacksize] = i;
            }
        }

        // Examine each node on the stack until none are left
        while (numsorted < net.Nnodes)
        {
            // ... if stack is empty then a cycle exists
            if (stacksize == 0)
            {
                //  ... add a non-sorted node connected to a sorted one to stack
                j = selectnonstacknode(pr, numsorted, indegree);
                if (j == 0) break;  // This shouldn't happen.
                indegree[j] = 0;
                stacksize++;
                stack[stacksize] = j;
            }

            // ... make the last node added to the stack the next
            //     in sorted order & remove it from the stack
            i = stack[stacksize];
            stacksize--;
            numsorted++;
            qual.SortedNodes[numsorted] = i;

            // ... for each outflow link from this node reduce the in-degree
            //     of its downstream node
            for (alink = net.Adjlist[i]; alink != null; alink = alink.next)
            {
                // ... k is the index of the next link incident on node i
                k = alink.link;

                // ... skip link if flow is negligible
                if (qual.FlowDir[k] == 0) continue;

                // ... link has flow out of node (downstream node n not equal to i)
                n = net.Link[k].N2;
                if (qual.FlowDir[k] < 0) n = net.Link[k].N1;

                // ... reduce degree of node n
                if (n != i && indegree[n] > 0)
                {
                    indegree[n]--;

                    // ... no more degree left so add node n to stack
                    if (indegree[n] == 0)
                    {
                        stacksize++;
                        stack[stacksize] = n;
                    }
                }
            }
        }
    }
    else errcode = 101;
    if (numsorted < net.Nnodes) errcode = 120;
    return errcode;
}

const selectnonstacknode = (pr:Project,numsorted:number,indegree:number[]) => {
/*
**--------------------------------------------------------------
**   Input:   numsorted = number of nodes that have been sorted
**            indegree = number of inflow links to each node
**   Output:  returns a node index
**   Purpose: selects a next node for sorting when a cycle exists.
**--------------------------------------------------------------
*/
    let net: Network = pr.network;
    let qual: Quality = pr.quality;

    let i: number, m: number, n: number;
    let alink: Padjlist;

    // Examine each sorted node in last in - first out order
    for (i = numsorted; i > 0; i--)
    {
        // For each link connected to the sorted node
        m = qual.SortedNodes[i];
        for (alink = net.Adjlist[m]; alink != null; alink = alink.next)
        {
            // ... n is the node of link k opposite to node m
            n = alink.node;

            // ... select node n if it still has inflow links
            if (indegree[n] > 0) return n;
        }
    }

    // If no node was selected by the above process then return the
    // first node that still has inflow links remaining
    for (i = 1; i <= net.Nnodes; i++)
    {
        if (indegree[i] > 0) return i;
    }
    return 0;
}

const initsegs = (pr:Project) => {
/*
**--------------------------------------------------------------
**   Input:   none
**   Output:  none
**   Purpose: initializes water quality volume segments in each
**            pipe and tank.
**--------------------------------------------------------------
*/
    let net: Network = pr.network;
    let qual: Quality = pr.quality;

    let j: number, k: number;
    let c: number;
    let v: number;
    let v1: number;

    // Add one segment with assigned downstream node quality to each pipe
    for (k = 1; k <= net.Nlinks; k++)
    {
        qual.FirstSeg[k] = null;
        qual.LastSeg[k] = null;
        if (net.Link[k].Type ==  LinkType.PIPE)
        {
            v = LINKVOL(k);
            j = net.Link[k].N2;
            c = qual.NodeQual[j];
            addseg(pr, k, v, c);
        }
    }

    // Initialize segments in tanks
    for (j = 1; j <= net.Ntanks; j++)
    {
        // Skip reservoirs
        if (net.Tank[j].A == 0.0) continue;

        // Establish initial tank quality & volume
        k = net.Tank[j].Node;
        c = net.Node[k].C0;
        v = net.Tank[j].V0;

        // Create one volume segment for entire tank
        k = net.Nlinks + j;
        qual.FirstSeg[k] = null;
        qual.LastSeg[k] = null;
        addseg(pr, k, v, c);

        // Create a 2nd segment for the 2-compartment tank model
        if (net.Tank[j].MixModel ==  MixType.MIX2)
        {
            // ... mixing zone segment
            v1 = Math.max(0, v - net.Tank[j].V1max);
            qual.FirstSeg[k].v = v1;

            // ... stagnant zone segment
            v = v - v1;
            addseg(pr, k, v, c);
        }
    }
}

const reversesegs = (pr:Project,k:number) => {
/*
**--------------------------------------------------------------
**   Input:   k = link index
**   Output:  none
**   Purpose: re-orients a link's segments when flow reverses.
**--------------------------------------------------------------
*/  
    let qual: Quality = pr.quality;
    let seg: Pseg;
    let nseg: Pseg;
    let pseg: Pseg;

    seg = qual.FirstSeg[k];
    qual.FirstSeg[k] = qual.LastSeg[k];
    qual.LastSeg[k] = seg;
    pseg = null;
    while (seg != null)
    {
        nseg = seg.prev;
        seg.prev = pseg;
        pseg = seg;
        seg = nseg;
    }
}

const addseg = (pr:Project,k:number,v:number,c:number) => {
/*
**-------------------------------------------------------------
**   Input:   k = segment chain index
**            v = segment volume
**            c = segment quality
**   Output:  none
**   Purpose: adds a segment to the start of a link
**            upstream of its current last segment.
**-------------------------------------------------------------
*/
    let qual: Quality = pr.quality;
    let seg: Pseg;

    // Grab the next free segment from the segment pool if available
    if (qual.FreeSeg != null)
    {
        seg = qual.FreeSeg;
        qual.FreeSeg = seg.prev;
    }

    // Otherwise allocate a new segment
    else
    {
        // Assuming Sseg is an interface or class defined elsewhere
        // and mempool_alloc is replaced by a direct instantiation or similar logic
        seg ={
            v:0,
            c:0,
            prev:null,
        } ;// Placeholder, actual implementation depends on Sseg definition
        if (seg == null)
        {
            qual.OutOfMemory = 1;
            return;
        }
    }

    // Assign volume and quality to the segment
    seg.v = v;
    seg.c = c;

    // Add the new segment to the end of the segment chain
    seg.prev = null;
    if (qual.FirstSeg[k] == null) qual.FirstSeg[k] = seg;
    if (qual.LastSeg[k] != null)  qual.LastSeg[k].prev = seg;
    qual.LastSeg[k] = seg;
}
