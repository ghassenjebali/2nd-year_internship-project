/*
 ******************************************************************************
 Project:      OWA EPANET
 Version:      2.2
 Module:       hydsolver.ts
 Description:  computes flows and pressures throughout a pipe network using
               Todini's Global Gradient Algorithm
 Authors:      see AUTHORS
 Copyright:    see AUTHORS
 License:      see LICENSE
 Last Updated: 07/15/2019
 ******************************************************************************
*/
import{Project,Smatrix,ABS,FULL,LinkType,StatusType,ControlType,MISSING,PumpType,DemandModelType,MINPDIFF,FieldType, Slink} from './types.h/index';
import {emitterheadloss,demandheadloss} from './hydcoeffs';
import{writerelerr,writeline,writestatchange,clocktime,writehyderr} from './report.ts';
import {headlosscoeffs,matrixcoeffs} from './hydcoeffs.ts';
import {FMT66,FMT67,FMT68,FMT61} from './Text.h/text.ts';
import {findpump} from './project.ts';
import {linkstatus,valvestatus} from './hydstatus';
import {linsolve} from './smatrix.ts';
// Hydraulic balance error for network being analyzed
export type Hydbalance = {
    maxheaderror: number;
    maxflowerror: number;
    maxflowchange: number;
    maxheadlink: number;
    maxflownode: number;
    maxflowlink: number;
}

// Exported functions
type hydsolve = (pr: Project, iter: number, relerr: number) => number;

// Imported functions
type linsolve = (sm: Smatrix, n: number) => number;  //(see SMATRIX.C)
type valvestatus = (pr: Project) => number;    //(see HYDSTATUS.C)
type linkstatus = (pr: Project) => number;     //(see HYDSTATUS.C)

// Local functions
type badvalve = (pr: Project, n: number) => number;
type pswitch = (pr: Project) => number;

type newflows = (pr: Project, hbal: Hydbalance) => number;
type newlinkflows = (pr: Project, hbal: Hydbalance, qsum: number, dqsum: number) => void;
type newemitterflows = (pr: Project, hbal: Hydbalance, qsum: number, dqsum: number) => void;
type newdemandflows = (pr: Project, hbal: Hydbalance, qsum: number, dqsum: number) => void;

type checkhydbalance = (pr: Project, hbal: Hydbalance) => void;
type hasconverged = (pr: Project, relerr: number, hbal: Hydbalance) => number;
type pdaconverged = (pr: Project) => number;
type reporthydbal = (pr: Project, hbal: Hydbalance) => void;


export const hydsolve = (pr: Project, iter: number, relerr: number) => {
/*
**-------------------------------------------------------------------
**  Input:   none
**  Output:  *iter   = # of iterations to reach solution
**           *relerr = convergence error in solution
**           returns error code
**  Purpose: solves network nodal equations for heads and flows
**           using Todini's Gradient algorithm
**
**  Notes:   Status checks on CVs, pumps and pipes to tanks are made
**           every CheckFreq iteration, up until MaxCheck iterations
**           are reached. Status checks on control valves are made
**           every iteration if DampLimit = 0 or only when the
**           convergence error is at or below DampLimit. If DampLimit
**           is > 0 then future computed flow changes are only 60% of
**           their full value. A complete status check on all links
**           is made when convergence is achieved. If convergence is
**           not achieved in MaxIter trials and ExtraIter > 0 then
**           another ExtraIter trials are made with no status changes
**           made to any links and a warning message is generated.
**
**   This procedure calls linsolve() which appears in SMATRIX.C.
**-------------------------------------------------------------------
*/
    const net = pr.network;
    const hyd = pr.hydraul;
    const sm = hyd.smatrix;
    const rpt = pr.report;

    let i:number;                     // Node index
    let errcode = 0;           // Node causing solution error
    let nextcheck:number;             // Next status check trial
    let maxtrials:number;             // Max. trials for convergence
    let newerr:number;                // New convergence error
    let valveChange:number;           // Valve status change flag
    let statChange:number;            // Non-valve status change flag
    let hydbal: Hydbalance = {
        maxheaderror: 0.0,
        maxflowerror: 0.0,
        maxflowchange: 0.0,
        maxheadlink: 0,
        maxflownode: 0,
        maxflowlink: 0
    }; // Ou une autre initialisation par défaut appropriée
    // Hydraulic balance errors
    let fullDemand:number;            // Full demand for a node (cfs)

    // Initialize status checking & relaxation factor
    nextcheck = hyd.CheckFreq;
    hyd.RelaxFactor = 1.0;
    
    // Initialize convergence criteria and PDA results
    hydbal.maxheaderror = 0.0;
    hydbal.maxflowchange = 0.0;
    hyd.DeficientNodes = 0;
    hyd.DemandReduction = 0.0;

    // Repeat iterations until convergence or trial limit is exceeded.
    // (ExtraIter used to increase trials in case of status cycling.)
    if (rpt.Statflag == FULL) writerelerr(pr, 0, 0);
    maxtrials = hyd.MaxIter;
    if (hyd.ExtraIter > 0) maxtrials += hyd.ExtraIter;
    iter = 1;
    while (iter <= maxtrials)
    {
        // Compute coefficient matrices A & F and solve A*H = F
        // where H = heads, A = Jacobian coeffs. derived from
        // head loss gradients, & F = flow correction terms.
        // Solution for H is returned in F from call to linsolve().

        headlosscoeffs(pr);
        matrixcoeffs(pr);
        errcode = linsolve(sm, net.Njuncs);

        // Matrix ill-conditioning problem - if control valve causing problem,
        // fix its status & continue, otherwise quit with no solution.
        if (errcode > 0)
        {
            if (badvalve(pr, sm.Order[errcode])) continue;
            else break;
        }

        // Update current solution.
        // (Row[i] = row of solution matrix corresponding to node i)
        for (i = 1; i <= net.Njuncs; i++)
        {
            hyd.NodeHead[i] = sm.F[sm.Row[i]];   // Update heads
        }
        newerr = newflows(pr, hydbal);             // Update flows
        relerr = newerr;

        // Write convergence error to status report if called for
        if (rpt.Statflag == FULL)
        {
            writerelerr(pr, iter, relerr);
        }

        // Apply solution damping & check for change in valve status
        hyd.RelaxFactor = 1.0;
        valveChange = 0.0;
        if (hyd.DampLimit > 0.0)
        {
            if (relerr <= hyd.DampLimit)
            {
                hyd.RelaxFactor = 0.6;
                valveChange = valvestatus(pr);
            }
        }
        else
        {
            valveChange = valvestatus(pr);
        }

        // Check for convergence
        if (hasconverged(pr, relerr, hydbal))
        {
            // We have convergence - quit if we are into extra iterations
            if (iter > hyd.MaxIter) break;

            // Quit if no status changes occur
            statChange = 0;
            if (valveChange)    statChange =1;
            if (linkstatus(pr)) statChange =1;
            if (pswitch(pr))    statChange =1;
            if (!statChange)    break;

            // We have a status change so continue the iterations
            nextcheck = iter + hyd.CheckFreq;
        }

        // No convergence yet - see if its time for a periodic status
        // check  on pumps, CV's, and pipes connected to tank
        else if (iter <= hyd.MaxCheck && iter == nextcheck)
        {
            linkstatus(pr);
            nextcheck += hyd.CheckFreq;
        }
        iter++;
    }

    // Iterations ended - report any errors.
    if (errcode > 0)
    {
        writehyderr(pr, sm.Order[errcode]);    // Ill-conditioned matrix error
        errcode = 110;
    }

    // Store actual junction outflow in NodeDemand & full demand in DemandFlow
    for (i = 1; i <= net.Njuncs; i++)
    {
        fullDemand = hyd.NodeDemand[i];
        hyd.NodeDemand[i] = hyd.DemandFlow[i] + hyd.EmitterFlow[i];
        hyd.DemandFlow[i] = fullDemand;
    }

    // Save convergence info
    hyd.RelativeError = relerr;
    hyd.MaxHeadError = hydbal.maxheaderror;
    hyd.MaxFlowChange = hydbal.maxflowchange;
    hyd.Iterations = iter;
    return errcode;
}


const badvalve = (pr: Project, n: number) => {
/*
**-----------------------------------------------------------------
**  Input:   n = node index
**  Output:  returns 1 if node n belongs to an active control valve,
**           0 otherwise
**  Purpose: determines if a node belongs to an active control valve
**           whose setting causes an inconsistent set of eqns. If so,
**           the valve status is fixed open and a warning condition
**           is generated.
**-----------------------------------------------------------------
*/
    const net  = pr.network;
    const hyd  = pr.hydraul;
    const rpt  = pr.report;
    const time = pr.times;

    let i: number;
    let k: number;
    let n1: number;
    let n2: number;
    let link: Slink;
    let t: LinkType;


    for (i = 1; i <= net.Nvalves; i++)
    {
        k = net.Valve[i].Link;
        link = net.Link[k];
        n1 = link.N1;
        n2 = link.N2;
        if (n == n1 || n == n2)
        {
            t = link.Type;
            if (t == LinkType.PRV || t == LinkType.PSV || t == LinkType.FCV)
            {
                if (hyd.LinkStatus[k] == StatusType.ACTIVE)
                {
                    if (rpt.Statflag == FULL)
                    {
                        pr.Msg = `${clocktime(rpt.Atime, time.Htime)}: Valve ${link.ID} caused ill-conditioning`;
                        writeline(pr, pr.Msg);
                    }
                    if (link.Type == LinkType.FCV) hyd.LinkStatus[k] = StatusType.XFCV;
                    else                   hyd.LinkStatus[k] = StatusType.XPRESSURE;
                    return 1;
                }
            }
            return 0;
        }
    }
    return 0;
}


const pswitch = (pr: Project) => {
/*
**--------------------------------------------------------------
**  Input:   none
**  Output:  returns 1 if status of any link changes, 0 if not
**  Purpose: adjusts settings of links controlled by junction
**           pressures after a hydraulic solution is found
**--------------------------------------------------------------
*/
    const net = pr.network;
    const hyd = pr.hydraul;
    const rpt = pr.report;

    let i: number;              // Control statement index
    let k: number;              // Index of link being controlled
    let n: number;              // Node controlling link k
    let reset: number;          // Flag on control conditions
    let change: number;         // Flag for status or setting change
    let anychange: number = 0;  // Flag for 1 or more control actions
    let s: StatusType;              // Current link status (char in C → string in TypeScript)
    let link: Slink;   

    // Check each control statement
    for (i = 1; i <= net.Ncontrols; i++)
    {
        reset = 0;
        k = net.Control[i].Link;
        if (k <= 0) continue;

        // Determine if control based on a junction, not a tank
        n = net.Control[i].Node;
        if (n > 0 && n <= net.Njuncs)
        {
            // Determine if control conditions are satisfied
            if (net.Control[i].Type == ControlType.LOWLEVEL &&
                hyd.NodeHead[n] <= net.Control[i].Grade + hyd.Htol)
            {
                reset = 1;
            }
            if (net.Control[i].Type == ControlType.HILEVEL &&
                hyd.NodeHead[n] >= net.Control[i].Grade - hyd.Htol)
            {
                reset = 1;
            }
        }

        // Determine if control forces a status or setting change
        if (reset == 1)
        {
            link = net.Link[k];
            change = 0;
            s = hyd.LinkStatus[k];
            if (link.Type == LinkType.PIPE)
            {
                if (s != net.Control[i].Status) change = 1;
            }
            if (link.Type == LinkType.PUMP)
            {
                if (hyd.LinkSetting[k] != net.Control[i].Setting) change = 1;
            }
            if (link.Type >= LinkType.PRV)
            {
                if (hyd.LinkSetting[k] != net.Control[i].Setting) change = 1;
                else if (hyd.LinkSetting[k] == MISSING && s != net.Control[i].Status)
                {
                    change = 1;
                }
            }

            // If a change occurs, update status & setting
            if (change)
            {
                hyd.LinkStatus[k] = net.Control[i].Status;
                if (link.Type > LinkType.PIPE)
                {
                    hyd.LinkSetting[k] = net.Control[i].Setting;
                }
                if (rpt.Statflag == FULL)
                {
                    writestatchange(pr, k, s, hyd.LinkStatus[k]);
                }
                anychange = 1;
            }
        }
    }
    return anychange;
}


const newflows = (pr: Project, hbal: Hydbalance) => {
/*
**----------------------------------------------------------------
**  Input:   hbal = ptr. to hydraulic balance information
**  Output:  returns solution convergence error
**  Purpose: updates link, emitter & demand flows after new
**           nodal heads are computed.
**----------------------------------------------------------------
*/
    const hyd = pr.hydraul;
    let dqsum: number;    // Network flow change
    let qsum: number;     // Network total flow


    // Initialize sum of flows & corrections
    qsum = 0.0;
    dqsum = 0.0;
    hbal.maxflowchange = 0.0;
    hbal.maxflowlink = 1;
    hbal.maxflownode = -1;

    // Update flows in all real and virtual links
    newlinkflows(pr, hbal, qsum, dqsum);
    newemitterflows(pr, hbal, qsum, dqsum);
    newdemandflows(pr, hbal, qsum, dqsum);

    // Return ratio of total flow corrections to total flow
    if (qsum > hyd.Hacc) return (dqsum / qsum);
    else return dqsum;
}


const newlinkflows = (pr: Project, hbal: Hydbalance, qsum: number, dqsum: number) => {
/*
**----------------------------------------------------------------
**  Input:   hbal = ptr. to hydraulic balance information
**           qsum = sum of current system flows
**           dqsum = sum of system flow changes
**  Output:  updates hbal, qsum and dqsum
**  Purpose: updates link flows after new nodal heads computed
**----------------------------------------------------------------
*/
    const net = pr.network;
    const hyd = pr.hydraul;

    let dh: number;        // Link head loss
    let dq: number;        // Link flow change
    let k: number;
    let n: number;
    let n1: number;
    let n2: number;
    let link: Slink;


    // Initialize net inflows (i.e., demands) at fixed grade nodes
    for (n = net.Njuncs + 1; n <= net.Nnodes; n++)
    {
        hyd.NodeDemand[n] = 0.0;
    }

    // Examine each link
    for (k = 1; k <= net.Nlinks; k++)
    {
        // Get link and its end nodes
        link = net.Link[k];
        n1 = link.N1;
        n2 = link.N2;

        // Apply flow update formula:
        //   dq = Y - P * (new head loss)
        //    P = 1 / (previous head loss gradient)
        //    Y = P * (previous head loss)
        // where P & Y were computed in hlosscoeff() in hydcoeffs.c

        dh = hyd.NodeHead[n1] - hyd.NodeHead[n2];
        dq = hyd.Y[k] - hyd.P[k] * dh;

        // Adjust flow change by the relaxation factor
        dq *= hyd.RelaxFactor;

        // Prevent flow in constant HP pumps from going negative
        if (link.Type == LinkType.PUMP)
        {
            n = findpump(net, k);
            if (net.Pump[n].Ptype == PumpType.CONST_HP && dq > hyd.LinkFlow[k])
            {
                dq = hyd.LinkFlow[k] / 2.0;
            }
        }

        // Update link flow and system flow summation
        hyd.LinkFlow[k] -= dq;
        qsum += ABS(hyd.LinkFlow[k]);
        dqsum += ABS(dq);

        // Update identity of element with max. flow change
        if (ABS(dq) > hbal.maxflowchange)
        {
            hbal.maxflowchange = ABS(dq);
            hbal.maxflowlink = k;
            hbal.maxflownode = -1;
        }

        // Update net flows to fixed grade nodes
        if (hyd.LinkStatus[k] > StatusType.CLOSED)
        {
            if (n1 > net.Njuncs) hyd.NodeDemand[n1] -= hyd.LinkFlow[k];
            if (n2 > net.Njuncs) hyd.NodeDemand[n2] += hyd.LinkFlow[k];
        }
    }
}


const newemitterflows = (pr: Project, hbal: Hydbalance, qsum: number, dqsum: number) => {
/*
**----------------------------------------------------------------
**  Input:   hbal = ptr. to hydraulic balance information
**           qsum = sum of current system flows
**           dqsum = sum of system flow changes
**  Output:  updates hbal, qsum and dqsum
**  Purpose: updates nodal emitter flows after new nodal heads computed
**----------------------------------------------------------------
*/
    const net = pr.network;
    const hyd = pr.hydraul;

    let i:number;
    let hloss:number;
    let hgrad:number;
    let dh:number;
    let dq:number;

    // Examine each network junction
    for (i = 1; i <= net.Njuncs; i++)
    {
        // Skip junction if it does not have an emitter
        if (net.Node[i].Ke == 0.0) continue;

        // Find emitter head loss and gradient
        [hloss,hgrad]=emitterheadloss(pr, i);

        // Compute flow change
        dh = hyd.NodeHead[i] - net.Node[i].El;
        dq = hyd.Y[i] - hyd.P[i] * dh;

        // Update emitter flow
        hyd.EmitterFlow[i] -= dq;
        qsum += ABS(hyd.EmitterFlow[i]);
        dqsum += ABS(dq);

        // Update identity of element with max. flow change
        if (ABS(dq) > hbal.maxflowchange)
        {
            hbal.maxflowchange = ABS(dq);
            hbal.maxflowlink = -1;
            hbal.maxflownode = i;
        }
    }
}
const newdemandflows = (pr: Project, hbal: Hydbalance, qsum: number, dqsum: number) => {
/*
**----------------------------------------------------------------
**  Input:   hbal = ptr. to hydraulic balance information
**           qsum = sum of current system flows
**           dqsum = sum of system flow changes
**  Output:  updates hbal, qsum and dqsum
**  Purpose: updates nodal pressure dependent demand flows after
**           new nodal heads computed
**----------------------------------------------------------------
*/
    const net = pr.network;
    const hyd = pr.hydraul;

    let dp: number;         // pressure range over which demand can vary (ft)
    let dq: number;         // change in demand flow (cfs)
    let n: number;          // exponent in head loss v. demand  function
    let hloss: number;      // current head loss through outflow junction (ft)
    let hgrad: number;      // head loss gradient with respect to flow (ft/cfs)
    let dh: number;         // new head loss through outflow junction (ft)
    let i: number;
    
    // Get demand function parameters
    if (hyd.DemandModel == DemandModelType.DDA) return;
    dp = Math.max((hyd.Preq - hyd.Pmin), MINPDIFF);
    n = 1.0 / hyd.Pexp;

    // Examine each junction
    for (i = 1; i <= net.Njuncs; i++)
    {
        // Skip junctions with no positive demand
        if (hyd.NodeDemand[i] <= 0.0) continue;
        
        // Find change in demand flow (see hydcoeffs.c)
        [ hloss, hgrad]=demandheadloss(pr, i, dp, n);
        dh = hyd.NodeHead[i] - net.Node[i].El - hyd.Pmin;
        dq = (hloss - dh) / hgrad;
        dq *= hyd.RelaxFactor;
        hyd.DemandFlow[i] -= dq;

        // Update system flow summation
        qsum += Math.abs(hyd.DemandFlow[i]);
        dqsum += Math.abs(dq);

        // Update identity of element with max. flow change
        if (Math.abs(dq) > hbal.maxflowchange)
        {
            hbal.maxflowchange = Math.abs(dq);
            hbal.maxflownode = i;
            hbal.maxflowlink = -1;
        }
    }
}


const checkhydbalance = (pr: Project, hbal: Hydbalance) => {
/*
**--------------------------------------------------------------
**   Input:   hbal = hydraulic balance errors
**   Output:  none
**   Purpose: finds the link with the largest head imbalance
**--------------------------------------------------------------
*/
    const net = pr.network;
    const hyd = pr.hydraul;

    let k: number;
    let n1: number;
    let n2: number;
    let dh: number;
    let headerror: number;
    let headloss: number;
    let link: Slink;

    hbal.maxheaderror = 0.0;
    hbal.maxheadlink = 1;
    headlosscoeffs(pr);
    for (k = 1; k <= net.Nlinks; k++)
    {
        if (hyd.LinkStatus[k] <= StatusType.CLOSED) continue;
        if (hyd.P[k] == 0.0) continue;
        link = net.Link[k];
        n1 = link.N1;
        n2 = link.N2;
        dh = hyd.NodeHead[n1] - hyd.NodeHead[n2];
        headloss = hyd.Y[k] / hyd.P[k];
        headerror = Math.abs(dh - headloss);
        if (headerror > hbal.maxheaderror)
        {
            hbal.maxheaderror = headerror;
            hbal.maxheadlink = k;
        }
    }
}


const hasconverged = (pr: Project, relerr: number, hbal: Hydbalance) => {
/*
**--------------------------------------------------------------
**   Input:   relerr = current total relative flow change
**            hbal   = current hydraulic balance errors
**   Output:  returns 1 if system has converged or 0 if not
**   Purpose: checks various criteria to see if system has
**            become hydraulically balanced
**--------------------------------------------------------------
*/
    const hyd = pr.hydraul;
    
    // Check that total relative flow change is small enough
    if (relerr > hyd.Hacc) return 0;

    // Find largest head loss error and absolute flow change
    checkhydbalance(pr, hbal);
    if (pr.report.Statflag == FULL)
    {
        reporthydbal(pr, hbal);
    }
    
    // Check that head loss error and flow change criteria are met
    if (hyd.HeadErrorLimit > 0.0 &&
        hbal.maxheaderror > hyd.HeadErrorLimit) return 0;
    if (hyd.FlowChangeLimit > 0.0 &&
        hbal.maxflowchange > hyd.FlowChangeLimit) return 0;
        
    // Check for pressure driven analysis convergence
    if (hyd.DemandModel == DemandModelType.PDA) return pdaconverged(pr);
    return 1;
}

const pdaconverged = (pr: Project) => {
/*
**--------------------------------------------------------------
**   Input:   none
**   Output:  returns 1 if PDA converged, 0 if not
**   Purpose: checks if pressure driven analysis has converged
**            and updates total demand deficit
**--------------------------------------------------------------
*/
    const hyd = pr.hydraul;

    const TOL = 0.001;
    let i:number, converged = 1;
    let totalDemand = 0.0, totalReduction = 0.0;
    
    hyd.DeficientNodes = 0;
    hyd.DemandReduction = 0.0;
    
    // Add up number of junctions with demand deficits
    for (i = 1; i <= pr.network.Njuncs; i++)
    {
        // Skip nodes whose required demand is non-positive
        if (hyd.NodeDemand[i] <= 0.0) continue;
        
        // Check for negative demand flow or positive demand flow at negative pressure
        if (hyd.DemandFlow[i] < -TOL) converged = 0;
        if (hyd.DemandFlow[i] > TOL &&
            hyd.NodeHead[i] - pr.network.Node[i].El - hyd.Pmin < -TOL)
            converged = 0;
            
        // Accumulate total required demand and demand deficit
        if (hyd.DemandFlow[i] + 0.0001 < hyd.NodeDemand[i])
        {
            hyd.DeficientNodes++;
            totalDemand += hyd.NodeDemand[i];
            totalReduction += hyd.NodeDemand[i] - hyd.DemandFlow[i];
        }
    }
    if (totalDemand > 0.0)
        hyd.DemandReduction = totalReduction / totalDemand * 100.0;
    return converged;
}


const reporthydbal = (pr: Project, hbal: Hydbalance) => {
/*
**--------------------------------------------------------------
**   Input:   hbal   = current hydraulic balance errors
**   Output:  none
**   Purpose: identifies links with largest flow change and
**            largest head loss error.
**--------------------------------------------------------------
*/
    const qchange = hbal.maxflowchange * pr.Ucf[FieldType.FLOW];
    const herror = hbal.maxheaderror * pr.Ucf[FieldType.HEAD];
    const qlink = hbal.maxflowlink;
    const qnode = hbal.maxflownode;
    const hlink = hbal.maxheadlink;
    if (qlink >= 1)
    {
        pr.Msg = `                      maximum  flow change = ${qchange.toFixed(4)} for Link ${pr.network.Link[qlink].ID}`;
        writeline(pr, pr.Msg);
    }
    else if (qnode >= 1)
    {
        pr.Msg = `                      maximum  flow change = ${qchange.toFixed(4)} for Node ${pr.network.Node[qnode].ID}`;
        writeline(pr, pr.Msg);
    }
    if (hlink >= 1)
    {
        pr.Msg = `                      maximum  head error  = ${herror.toFixed(4)} for Link ${pr.network.Link[hlink].ID}\n`;
        writeline(pr, pr.Msg);
    }
}


