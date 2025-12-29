import {GPMperCFS, Project, Psource,Network,QualType,Hydraul,Quality,Times, MIN, Pseg,SourceType,NodeType,MAX,FieldType,StatusType, SGN, FlowDirection   } from './types.h/index'
import {savefinaloutput,writemassbalance} from './output';
import {transport,sortnodes} from './qualroute';
import {saveoutput} from './output';
import {ratecoeffs} from './qualreact';
// Stagnant flow tolerance
const Q_STAGNANT = 0.005 / GPMperCFS;     // 0.005 gpm = 1.114e-5 cfs

// Exported functions
type findsourcequal=(pr:Project, n:number, m:number, k:number)=>number;

// Imported functions
type   setreactflag=(pr:Project)=>number;
type  getucf=(n:number)=>number;
type   ratecoeffs=(pr:Project)=>number;
type  initsegs=(pr:Project )=>void;
type  reversesegs=(pr:Project , n:number)=>void;
type    sortnodes=(pr:Project )=>number;
type   transport=(pr:Project , n:number)=>void;

// Local functions
type sourcequal=(pr:Project , p:Psource)=>number;
type   evalmassbalance=(pr:Project )=>void;
type  findstoredmass=(pr:Project)=>number;
type    flowdirchanged=(pr:Project )=>number;


const openqual=(pr:Project)=>
/*
**--------------------------------------------------------------
**   Input:   none
**   Output:  returns error code
**   Purpose: opens water quality solver
**--------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const qual = pr.quality;

    let errcode = 0;
    let n:number;

    // Return if no quality analysis requested
    if (qual.Qualflag == QualType.NONE) return errcode;

    // Build nodal adjacency lists if they don't already exist
    if (net.Adjlist == null)
    {
        errcode = buildadjlists(net);
        if (errcode ) return errcode;
    }

    // Create a memory pool for water quality segments
    qual.OutOfMemory = 0;
    qual.SegPool = mempool_create();
    if (qual.SegPool == null) errcode = 101;

    // Allocate arrays for link flow direction & reaction rates
    n = net.Nlinks + 1;
    qual.FlowDir = new Array(n).fill(0);
    qual.PipeRateCoeff = new Array(n).fill(0);

    // Allocate arrays used for volume segments in links & tanks
    n = net.Nlinks + net.Ntanks + 1;
    qual.FirstSeg = new Array(n).fill(null);
    qual.LastSeg = new Array(n).fill(null);

    // Allocate memory for topologically sorted nodes
    qual.SortedNodes = new Array(n).fill(0);

    //ERRCODE(MEMCHECK(qual.FlowDir));
    //ERRCODE(MEMCHECK(qual.PipeRateCoeff));
    //ERRCODE(MEMCHECK(qual.FirstSeg));
    //ERRCODE(MEMCHECK(qual.LastSeg));
    //ERRCODE(MEMCHECK(qual.SortedNodes));
    return errcode;
}


const initqual=(pr:Project)=>
/*
**--------------------------------------------------------------
**   Input:   none
**   Output:  none
**   Purpose: re-initializes water quality solver
**--------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const hyd :Hydraul = pr.hydraul;
    const qual:Quality = pr.quality;
    const time:Times = pr.times;

    let i: number;
    let errcode: number = 0;


    // Re-position hydraulics file
    if (!hyd.OpenHflag)
    {
        fseek(pr.outfile.HydFile, pr.outfile.HydOffset, SEEK_SET);
    }

    // Set elapsed times to zero
    time.Qtime = 0;
    time.Htime = 0;
    time.Rtime = time.Rstart;
    pr.report.Nperiods = 0;

    // Initialize node quality
    for (i = 1; i <= net.Nnodes; i++)
    {
        if (qual.Qualflag == QualType.TRACE) qual.NodeQual[i] = 0.0;
        else                         qual.NodeQual[i] = net.Node[i].C0;
        if (net.Node[i].S != null) net.Node[i].S.Smass = 0.0;
    }
    if (qual.Qualflag == QualType.NONE) return errcode;

    // Initialize tank quality
    for (i = 1; i <= net.Ntanks; i++)
    {
        net.Tank[i].C = qual.NodeQual[net.Tank[i].Node];
    }

    // Initialize quality at trace node (if applicable)
    if (qual.Qualflag == QualType.TRACE) qual.NodeQual[qual.TraceNode] = 100.0;

    // Compute Schmidt number
    if (qual.Diffus > 0.0) qual.Sc = hyd.Viscos / qual.Diffus;
    else                    qual.Sc = 0.0;

    // Compute unit conversion factor for bulk react. coeff.
    qual.Bucf = getucf(qual.BulkOrder);
    qual.Tucf = getucf(qual.TankOrder);

    // Check if modeling a reactive substance
    qual.Reactflag = setreactflag(pr);

    // Reset memory pool used for pipe & tank segments
    qual.FreeSeg = null;
    mempool_reset(qual.SegPool);

    // Create initial set of pipe & tank segments
    initsegs(pr);

    // Initialize link flow direction indicator
    for (i = 1; i <= net.Nlinks; i++) qual.FlowDir[i] = FlowDirection.ZERO_FLOW;

    // Initialize avg. reaction rates
    qual.Wbulk = 0.0;
    qual.Wwall = 0.0;
    qual.Wtank = 0.0;
    qual.Wsource = 0.0;

    // Initialize mass balance components
    qual.MassBalance.initial = findstoredmass(pr);
    qual.MassBalance.inflow = 0.0;
    qual.MassBalance.outflow = 0.0;
    qual.MassBalance.reacted = 0.0;
    qual.MassBalance.final = 0.0;
    qual.MassBalance.ratio = 0.0;
    return errcode;
}


const runqual=(pr:Project, t:{value:number})=>
/*
**--------------------------------------------------------------
**   Input:   none
**   Output:  t = current simulation time (sec)
**   Returns: error code
**   Purpose: retrieves hydraulics for next hydraulic time step
**            (at time t) and saves current results to file
**--------------------------------------------------------------
*/
{
    const hyd = pr.hydraul;
    const qual = pr.quality;
    const time = pr.times;

    let hydtime: number = 0;       // Hydraulic solution time
    let hydstep: number = 0;       // Hydraulic time step
    let errcode: number = 0;

    // Update reported simulation time
    t.value = time.Qtime;

    // Read hydraulic solution from hydraulics file
    if (time.Qtime == time.Htime)
    {
        // Read hydraulic results from file
        if (!hyd.OpenHflag)
        {
            if (!readhyd(pr, &hydtime)) return 307;
            if (!readhydstep(pr, &hydstep)) return 307;
            time.Htime = hydtime;
        }

        // Save current results to output file
        if (time.Htime >= time.Rtime)
        {
            if (pr.outfile.Saveflag)
            {
                errcode = saveoutput(pr);
                pr.report.Nperiods++;
            }
            time.Rtime += time.Rstep;
        }
        if (errcode) return errcode;

        // If simulating water quality
        if (qual.Qualflag != QualType.NONE && time.Qtime < time.Dur)
        {
            // ... compute reaction rate coeffs.
            if (qual.Reactflag && qual.Qualflag != QualType.AGE) ratecoeffs(pr);

            // ... topologically sort network nodes if flow directions change
            if (flowdirchanged(pr) == 1)
            {
                errcode = sortnodes(pr);
            }
        }
        if (!hyd.OpenHflag) time.Htime = hydtime + hydstep;
    }
    return errcode;
}


const nextqual=(pr:Project, tstep:{value:number})=>
/*
**--------------------------------------------------------------
**   Input:   none
**   Output:  tstep = time step (sec) over which quality was updated
**   Returns: error code
**   Purpose: updates water quality in network until next hydraulic
**            event occurs (after tstep secs.)
**--------------------------------------------------------------
*/
{
    const qual:Quality = pr.quality;
    const time:Times = pr.times;

    let hydstep: number;            // Time step until next hydraulic event
    let dt: number, qtime: number;
    let errcode: number = 0;

    // Find time step till next hydraulic event
    tstep.value= 0;
    hydstep = 0;
    if (time.Htime <= time.Dur) hydstep = time.Htime - time.Qtime;

    // Perform water quality routing over this time step
    if (qual.Qualflag !=  QualType.NONE && hydstep > 0)
    {
        // Repeat over each quality time step until tstep is reached
        qtime = 0;
        while (!qual.OutOfMemory && qtime < hydstep)
        {
            dt = MIN(time.Qstep, hydstep - qtime);
            qtime += dt;
            transport(pr, dt);
        }
        if (qual.OutOfMemory) errcode = 101;
    }

    // Update mass balance ratio
    evalmassbalance(pr);

    // Update current time
    if (!errcode) tstep.value = hydstep;
    time.Qtime += hydstep;

    // If no more time steps remain
    if (!errcode && tstep.value == 0)
    {
        // ... report overall mass balance
        if (qual.Qualflag !=  QualType.NONE && pr.report.Statflag)
        {
            writemassbalance(pr);
        }

        // ... write the final portion of the binary output file
        if (pr.outfile.Saveflag) errcode = savefinaloutput(pr);
    }
    return errcode;
}


const stepqual=(pr:Project, tleft:{value:number})=>
/*
**--------------------------------------------------------------
**   Input:   none
**   Output:  tleft = time left in simulation
**   Returns: error code
**   Purpose: updates quality conditions over a single
**            quality time step
**--------------------------------------------------------------
*/
{
    const qual:Quality = pr.quality;
    const time:Times = pr.times;

    let dt: number;
    let hstep: number;
    let t: {value:number};
    let tstep: number;
    let errcode: number = 0;


    tstep = time.Qstep;
    do
    {
        // Set local time step to quality time step
        dt = tstep;

        // Find time step until next hydraulic event
        let hstep = time.Htime - time.Qtime;
        
        // If next hydraulic event occurs before end of local time step
        if (hstep < dt)
        {
            // ... adjust local time step to next hydraulic event
            dt = hstep;

            // ... transport quality over local time step
            if (qual.Qualflag !=  QualType.NONE) transport(pr, dt);
            time.Qtime += dt;

            // ... quit if running quality concurrently with hydraulics
            if (pr.hydraul.OpenHflag) break;

            // ... otherwise call runqual() to update hydraulics
            errcode = runqual(pr, t);
            time.Qtime = t;
        }

        // Otherwise transport quality over current local time step
        else
        {
            if (qual.Qualflag !=  QualType.NONE) transport(pr, dt);
            time.Qtime += dt;
        }

        // Reduce quality time step by local time step
        tstep -= dt;
        if (qual.OutOfMemory) errcode = 101;

    } while (!errcode && tstep > 0);

    // Update mass balance ratio
    evalmassbalance(pr);

    // Update total simulation time left
    tleft.value = time.Dur - time.Qtime;

    // If no more time steps remain
    if (!errcode && tleft.value == 0)
    {
        // ... report overall mass balance
        if (qual.Qualflag !=  QualType.NONE && pr.report.Statflag)
        {
            writemassbalance(pr);
        }

        // ... write the final portion of the binary output file
        if (pr.outfile.Saveflag) errcode = savefinaloutput(pr);
    }
    return errcode;
}


const closequal=(pr:Project)=>
/*
**--------------------------------------------------------------
**   Input:   none
**   Output:  returns error code
**   Purpose: closes water quality solver
**--------------------------------------------------------------
*/
{
    let qual :Quality= pr.quality;
    let errcode = 0;

    if (qual.Qualflag != QualType.NONE)
    {
        // if (qual.SegPool) mempool_delete(qual.SegPool);
        // FREE(qual.FirstSeg);
        // FREE(qual.LastSeg);
        // FREE(qual.PipeRateCoeff);
        // FREE(qual.FlowDir);
        // FREE(qual.SortedNodes);
    }
    return errcode;
}


export const avgqual=(pr:Project, k:number)=>
/*
**--------------------------------------------------------------
**   Input:   k = link index
**   Output:  returns quality concentration
**   Purpose: computes current average quality in link k
**--------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const qual:Quality = pr.quality;

    let vsum = 0.0;
    let msum = 0.0;
    let seg:Pseg;

    if (qual.Qualflag ==  QualType.NONE) return 0.0;

    // Sum up the quality and volume in each segment of the link
    if (qual.FirstSeg != null)
    {
        seg = qual.FirstSeg[k];
        while (seg != null)
        {
            vsum += seg.v;
            msum += (seg.c) * (seg.v);
            seg = seg.prev;
        }
    }

    // Compute average quality if link has volume
    if (vsum > 0.0) return (msum / vsum);

    // Otherwise use the average quality of the link's end nodes
    else
    {
        return ((qual.NodeQual[net.Link[k].N1] +
            qual.NodeQual[net.Link[k].N2]) / 2.);
    }
}


export const findsourcequal=(pr:Project, n:number, volout:number, tstep:number)=>
/*
**---------------------------------------------------------------------
**   Input:   n = node index
**            volout = volume of node outflow over time step
**            tstep = current quality time step
**   Output:  returns concentration added by an external quality source.
**   Purpose: computes contribution (if any) of mass addition from an
**            external quality source at a node.
**---------------------------------------------------------------------
*/
{
    const net:Network =pr.network;
    const hyd:Hydraul =pr.hydraul;
    const qual:Quality =pr.quality;
    const time:Times =pr.times;

    let massadded: number = 0.0;
    let c: number;
    let source: Psource;
    // Sources only apply to CHEMICAL analyses
    if (qual.Qualflag != QualType.CHEM) return 0.0;

    // Return 0 if node is not a quality source or has no outflow
    source = net.Node[n].S;
    if (source == null)    return 0.0;
    if (source.C0 == 0.0) return 0.0;
    if (volout / tstep <= Q_STAGNANT) return 0.0;

    // Added source concentration depends on source type
    c = sourcequal(pr, source);
    switch (source.Type)
    {
        // Concentration Source:
        case SourceType.CONCEN:
        if (net.Node[n].Type == NodeType.JUNCTION)
        {
            // ... source requires a negative demand at the node
            if (hyd.NodeDemand[n] < 0.0)
            {
                c = -c * hyd.NodeDemand[n] * tstep / volout;
            }
            else c = 0.0;
        }
        break;

        // Mass Inflow Booster Source:
        case SourceType.MASS:
            // ... convert source input from mass/sec to concentration
            c = c * tstep / volout;
            break;

        // Setpoint Booster Source:
        // Source quality is difference between source strength
        // & node quality
        case SourceType.SETPOINT:
            c = MAX(c - qual.NodeQual[n], 0.0);
            break;

        // Flow-Paced Booster Source:
        // Source quality equals source strength
        case SourceType.FLOWPACED:
            break;
    }

    // Source mass added over time step = source concen. * outflow volume
    massadded = c * volout;

    // Update source's total mass added
    source.Smass += massadded;

    // Update Wsource
    if (time.Htime >= time.Rstart)
    {
        qual.Wsource += massadded;
    }
    return c;
}


const sourcequal=(pr:Project, source:Psource)=>
/*
**--------------------------------------------------------------
**   Input:   source = a water quality source object
**   Output:  returns strength of quality source
**   Purpose: determines source strength in current time period
**--------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const time:Times = pr.times;

    let i:number;
    let k:number;
    let c:number;

    // Get source concentration (or mass flow) in original units
    if (source !=null){
        c = source.C0;

        // Convert mass flow rate from min. to sec.
        // and convert concen. from liters to cubic feet
        if (source.Type == SourceType.MASS) c /= 60.0;
        else                      c /= pr.Ucf[FieldType.QUALITY];

        // Apply time pattern if assigned
        i = source.Pat;
        if (i == 0)  return c;
        k = ((time.Qtime + time.Pstart) / time.Pstep) %
            net.Pattern[i].Length;
        return (c * net.Pattern[i].F[k]);
        }
}


const evalmassbalance=(pr:Project)=>
/*
**--------------------------------------------------------------
**   Input:   none
**   Output:  none
**   Purpose: computes the overall mass balance ratio of a
**            quality constituent.
**--------------------------------------------------------------
*/
{
    const qual:Quality = pr.quality;

    let massin:number;
    let massout:number;
    let massreacted:number;

    if (qual.Qualflag == QualType.NONE) qual.MassBalance.ratio = 1.0;
    else
    {
        qual.MassBalance.final = findstoredmass(pr);
        massin = qual.MassBalance.initial + qual.MassBalance.inflow;
        massout = qual.MassBalance.outflow + qual.MassBalance.final;
        massreacted = qual.MassBalance.reacted;
        if (massreacted > 0.0) massout += massreacted;
        else                   massin -= massreacted;
        if (massin == 0.0) qual.MassBalance.ratio = 1.0;
        else               qual.MassBalance.ratio = massout / massin;
    }
}


const findstoredmass=(pr:Project)=>
/*
**--------------------------------------------------------------
**   Input:   none
**   Output:  returns total constituent mass stored in the network
**   Purpose: finds the current mass of a constituent stored in
**            all pipes and tanks.
**--------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const qual:Quality = pr.quality;

    let i:number;
    let k:number;
    let totalmass = 0.0;
    let seg:Pseg;

    // Mass residing in each pipe
    for (k = 1; k <= net.Nlinks; k++)
    {
        // Sum up the quality and volume in each segment of the link
        seg = qual.FirstSeg[k];
        while (seg != null)
        {
            totalmass += (seg.c) * (seg.v);
            seg = seg.prev;
        }
    }

    // Mass residing in each tank
    for (i = 1; i <= net.Ntanks; i++)
    {
        // ... skip reservoirs
        if (net.Tank[i].A == 0.0) continue;

        // ... add up mass in each volume segment
        else
        {
            k = net.Nlinks + i;
            seg = qual.FirstSeg[k];
            while (seg != null)
            {
                totalmass += seg.c * seg.v;
                seg = seg.prev;
            }
        }
    }
    return totalmass;
}

const flowdirchanged=(pr:Project)=>
/*
**--------------------------------------------------------------
**   Input:   none
**   Output:  returns TRUE if flow direction changes in any link
**   Purpose: finds new flow directions for each network link.
**--------------------------------------------------------------
*/
{
    const hyd:Hydraul = pr.hydraul;
    const qual :Quality= pr.quality;

    let k:number;
    let result = 0;
    let newdir:number;
    let olddir:number;
    let q:number;

    // Examine each network link
    for (k = 1; k <= pr.network.Nlinks; k++)
    {
        // Determine sign (+1 or -1) of new flow rate
        olddir = qual.FlowDir[k];
        q = (hyd.LinkStatus[k] <= StatusType.CLOSED) ? 0.0 : hyd.LinkFlow[k];
        newdir = SGN(q);

        // Indicate if flow is negligible
        if (fabs(q) < Q_STAGNANT) newdir = 0;

        // Reverse link's volume segments if flow direction changes sign
        if (newdir * olddir < 0) reversesegs(pr, k);

        // If flow direction changes either sign or magnitude then set
        // result to true (e.g., if a link's positive flow becomes
        // negligible then the network still needs to be re-sorted)
        if (newdir != olddir) result = 1;

        // ... replace old flow direction with the new direction
        qual.FlowDir[k] = newdir;
    }
    return result;
}
