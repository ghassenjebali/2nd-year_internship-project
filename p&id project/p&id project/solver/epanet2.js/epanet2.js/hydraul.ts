import {ERRCODE, Project,Slink,Stank,Spump,StatusType,LinkType,MISSING,ABS,Hydraul,Times,Network,MAX,SQR, Pdemand, Scontrol,ControlType,ROUND,MIN,Scurve,FieldType,PumpType} from './types.h/index';
import {createsparse,freesparse} from './smatrix';
import {resistcoeff} from './hydcoeffs';
import {hydsolve} from './hydsolver';
import {writehydstat,writecontrolaction,writehydwarn} from './report';
import {savehydstep,savehyd} from './output';
import {findpump,interp} from './project';
import {checkrules} from './rules';
const QZERO:number = 1.e-6;  // Equivalent to zero flow in cfs
const SECperDAY:number=86400;
const   KWperHP:number=   0.7457;
// Imported functions
type tsp= {tstep:number};
declare type createsparse =(pr:Project)=>number;
declare type freeparse =(pr:Project)=>void ;
declare type hydsolve=(pr:Project, k:{iter:number}, d:{relerr:number})=>number;

// Local functions
declare type allocmatrix = (pr: Project) => number;

declare type freematrix = (pr: Project) => void;

declare type initlinkflow = (
  pr: Project,
  linkIndex: number,
  status: StatusType,  // assuming 'char' means single-char string
  value: number
) => void;

declare type demands = (pr: Project) => void;

declare type controls = (pr: Project) => number;

declare type timestep = (pr: Project) => number;

declare type controltimestep = (pr: Project, time: number[]) => void;


declare type ruletimestep = (pr: Project, time: number[]) => void;


declare type addenergy = (pr: Project, time: number) => void;

declare type tanklevels = (pr: Project, time: number) => void;

declare type resetpumpflow = (pr: Project, pumpIndex: number) => void;

const openhyd =(pr:Project):number=>
/*
 *--------------------------------------------------------------
 *  Input:   none
 *  Output:  returns error code
 *  Purpose: opens hydraulics solver system
 *--------------------------------------------------------------
*/
{
    let i: number;
    let errcode: number = 0;
    let link: Slink;  // assuming Slink is a defined interface or class


    // Check for too few nodes & no fixed grade nodes
    if (pr.network.Nnodes < 2) errcode = 223;
    else if (pr.network.Ntanks == 0) errcode = 224;

    // Allocate memory for sparse matrix structures (see SMATRIX.C)
    ERRCODE(createsparse(pr));

    // Allocate memory for hydraulic variables
    ERRCODE(allocmatrix(pr));

    // Check for unconnected nodes
    if (!errcode) for (i = 1; i <= pr.network.Njuncs; i++)
    {
        if (pr.network.Adjlist[i] == null)
        {
            errcode = 233;
            break;
        }
    }

    // Initialize link flows
    if (!errcode) for (i = 1; i <= pr.network.Nlinks; i++)
    {
        link = pr.network.Link[i];
        initlinkflow(pr, i, link.Status, link.Kc);
    }
    return errcode;
}
const inithyd=(pr:Project, initflag:number)=>
/*
**--------------------------------------------------------------
**  Input:   initflag > 0 if link flows should be re-initialized
**                    = 0 if not
**  Output:  none
**  Purpose: initializes hydraulics solver system
**--------------------------------------------------------------
*/
{
    const net = pr.network;
    const hyd = pr.hydraul;
    const out = pr.outfile;
    const time = pr.times;

    let i: number;


   let tank: Stank;
   let link: Slink;
   let pump: Spump;

    // Initialize tanks
    for (i = 1; i <= net.Ntanks; i++)
    {
        tank = net.Tank[i];
        tank.V = tank.V0;
        hyd.NodeHead[tank.Node] = tank.H0;
        hyd.NodeDemand[tank.Node] = 0.0;
        hyd.OldStatus[net.Nlinks+i] = StatusType.TEMPCLOSED;
    }

    // Initialize emitter flows
    hyd.EmitterFlow.fill(0);
    for (i = 1; i <= net.Nnodes; i++)
    {
        net.Node[i].ResultIndex = i;
        if (net.Node[i].Ke > 0.0) hyd.EmitterFlow[i] = 1.0;
    }

    // Initialize links
    for (i = 1; i <= net.Nlinks; i++)
    {
        link = net.Link[i];
        link.ResultIndex = i;

        // Initialize status and setting
        hyd.LinkStatus[i] = link.Status;
        hyd.LinkSetting[i] = link.Kc;

        // Compute flow resistance
        resistcoeff(pr, i);

        // Start active control valves in ACTIVE position
        if (
            (link.Type == LinkType.PRV || link.Type ==  LinkType.PSV
            || link.Type ==  LinkType.FCV) && (link.Kc != MISSING)
        ) hyd.LinkStatus[i] = StatusType.ACTIVE;

        // Initialize flows if necessary
        if (hyd.LinkStatus[i] <=  StatusType.CLOSED)
        {
            hyd.LinkFlow[i] = QZERO;
        }
        else if (ABS(hyd.LinkFlow[i]) <= QZERO || initflag > 0)
        {
            initlinkflow(pr, i, hyd.LinkStatus[i], hyd.LinkSetting[i]);
        }

        // Save initial status
        hyd.OldStatus[i] = hyd.LinkStatus[i];
    }

    // Initialize pump energy usage
    for (i = 1; i <= net.Npumps; i++)
    {
        pump = net.Pump[i];
        pump.Energy.Efficiency = 0.0;
        pump.Energy.TimeOnLine = 0.0;
        pump.Energy.KwHrs = 0.0;
        pump.Energy.KwHrsPerFlow = 0.0;
        pump.Energy.MaxKwatts = 0.0;
        pump.Energy.TotalCost = 0.0;
    }

    // Re-position hydraulics file
    if (pr.outfile.Saveflag)
    {
        fseek(out.HydFile,out.HydOffset,SEEK_SET);
    }

    // Initialize current time
    hyd.Haltflag = 0;
    time.Htime = 0;
    time.Hydstep = 0;
    time.Rtime = time.Rstep;
}


const runhyd=(pr:Project, t:number)=>
/*
**--------------------------------------------------------------
**  Input:   none
**  Output:  t = pointer to current time (in seconds)
**  Returns: error code
**  Purpose: solves network hydraulics in a single time period
**--------------------------------------------------------------
*/
{
    const hyd = pr.hydraul;
    const time = pr.times;
    const rpt = pr.report;

            // Iteration count
    let errcode:number;       // Error code
         // Solution accuracy
    
    // Find new demands & control actions
    t = time.Htime;
    demands(pr);
    controls(pr);
    const iter:{iter:number}={iter:0};
    const relerr:{relerr:number}={relerr:0};
    // Solve network hydraulic equations
    errcode = hydsolve(pr,iter,relerr);
    if (!errcode)
    {
        // Report new status & save results
        if (rpt.Statflag) writehydstat(pr,iter,relerr);

        // If system unbalanced and no extra trials
        // allowed, then activate the Haltflag
        if (relerr.relerr > hyd.Hacc && hyd.ExtraIter == -1)
        {
            hyd.Haltflag = 1;
        }

        // Report any warning conditions
        if (!errcode) errcode = writehydwarn(pr,iter,relerr);
   }
   return errcode;
}
const nexthyd=(pr:Project , tstep:number)=>
/*
**--------------------------------------------------------------
**  Input:   none
**  Output:  tstep = pointer to time step (in seconds)
**  Returns: error code
**  Purpose: finds length of next time step & updates tank
**           levels and rule-based contol actions
**--------------------------------------------------------------
*/
{
    const hyd: Hydraul = pr.hydraul;
    const time:Times = pr.times;

    let hydstep:number;         // Actual time step
    let errcode :number = 0;     // Error code

    // Save current results to hydraulics file and
    // force end of simulation if Haltflag is active
    if (pr.outfile.Saveflag) errcode = savehyd(pr, time.Htime);
    if (hyd.Haltflag) time.Htime = time.Dur;

    // Compute next time step & update tank levels
    tstep = 0;
    hydstep = 0;
    if (time.Htime < time.Dur) hydstep = timestep(pr);
    if (pr.outfile.Saveflag) errcode = savehydstep(pr,hydstep);

    // Compute pumping energy
    if (time.Dur == 0) addenergy(pr,0);
    else if (time.Htime < time.Dur) addenergy(pr,hydstep);

    // More time remains - update current time
    if (time.Htime < time.Dur)
    {
        time.Htime += hydstep;
        if (!pr.quality.OpenQflag)
        {
            if (time.Htime >= time.Rtime) time.Rtime += time.Rstep;
        }
    }

    // No more time remains - force completion of analysis
    else
    {
        time.Htime++;
        if (pr.quality.OpenQflag) time.Qtime++;
    }
    tstep = hydstep;
    return errcode;
}

const closehyd=(pr)=>
/*
**--------------------------------------------------------------
**  Input:   none
**  Output:  returns error code
**  Purpose: closes hydraulics solver system
**--------------------------------------------------------------
*/
{
    freesparse(pr);
    freematrix(pr);
}


const allocmatrix=(pr)=>
/*
**--------------------------------------------------------------
**  Input:   none
**  Output:  returns error code
**  Purpose: allocates memory used for solution matrix coeffs.
**--------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const hyd:Hydraul  = pr.hydraul;

    let errcode:number = 0;

   hyd.P = new Array(net.Nlinks + 1).fill(0);                // number[]
   hyd.Y = new Array(net.Nlinks + 1).fill(0);                // number[]
   hyd.DemandFlow = new Array(net.Nnodes + 1).fill(0);       // number[]
   hyd.EmitterFlow = new Array(net.Nnodes + 1).fill(0);      // number[]
   hyd.Xflow = new Array(MAX(net.Nnodes + 1, net.Nlinks + 1)).fill(0); // number[]
   hyd.OldStatus = new Array<StatusType>(net.Nlinks + net.Ntanks + 1).fill(StatusType.CLOSED); // Or any default

    //ERRCODE(MEMCHECK(hyd.P));
    // ERRCODE(MEMCHECK(hyd.Y));
    // ERRCODE(MEMCHECK(hyd.DemandFlow));
    // ERRCODE(MEMCHECK(hyd.EmitterFlow));
    // ERRCODE(MEMCHECK(hyd.Xflow));
    // ERRCODE(MEMCHECK(hyd.OldStatus));
    return errcode;
}


const freematrix=(pr)=>
/*
**--------------------------------------------------------------
**  Input:   none
**  Output:  none
**  Purpose: frees memory used for solution matrix coeffs.
**--------------------------------------------------------------
*/
{
    const hyd:Hydraul = pr.hydraul;

    // delete hyd.P;
    // free(hyd->Y);
    // free(hyd->DemandFlow);
    // free(hyd->EmitterFlow);
    // free(hyd->Xflow);
    // free(hyd->OldStatus);
}

const initlinkflow:initlinkflow=(pr,i, s,k)=>
/*
**--------------------------------------------------------------------
**  Input:   i = link index
**           s = link status
**           k = link setting (i.e., pump speed)
**  Output:  none
**  Purpose: sets initial flow in link to QZERO if link is closed,
**           to design flow for a pump, or to flow at velocity of
**           1 fps for other links.
**--------------------------------------------------------------------
*/
{
    const hyd:  Hydraul = pr.hydraul;
    const n:  Network= pr.network;

    const link:Slink = n.Link[i];

    if (s ==  StatusType.CLOSED)
    {
        hyd.LinkFlow[i] = QZERO;
    }
    else if (link.Type == LinkType.PUMP)
    {
        hyd.LinkFlow[i] = k * n.Pump[findpump(n,i)].Q0;
    }
    else
    {
        hyd.LinkFlow[i] = Math.PI * SQR(link.Diam)/4.0;
    }
}

export const  setlinkstatus=(pr:Project,index:number,  value: number ,s:{status:StatusType }, k: { value: number })=>
/*----------------------------------------------------------------
**  Input:   index  = link index
**           value  = 0 (CLOSED) or 1 (OPEN)
**           s      = pointer to link status
**           k      = pointer to link setting
**  Output:  none
**  Purpose: sets link status to OPEN or CLOSED
**----------------------------------------------------------------
*/
{
    const net:Network = pr.network;

    const link:Slink = net.Link[index];
    const t :LinkType= link.Type;

    // Status set to open
    if (value == 1)
    {
        // Adjust link setting for pumps & valves
        if (t == LinkType.PUMP)
        {
            k.value = 1.0;
            // Check if a re-opened pump needs its flow reset            
            if (s.status == StatusType.CLOSED) resetpumpflow(pr, index);
        }
        if (t > LinkType.PUMP &&  t != LinkType.GPV) k.value= MISSING;
        s.status = StatusType.OPEN;
     }

     // Status set to closed
     else if (value == 0)
     {
         // Adjust link setting for pumps & valves
         if (t == LinkType.PUMP) k.value = 0.0;
         if (t > LinkType.PUMP && t != LinkType.GPV) k.value = MISSING;
         s.status=  StatusType.CLOSED;
     }
}


export const  setlinksetting=(pr:Project, index:number, value:number, s:{status:StatusType }, k: { value: number })=>
/*----------------------------------------------------------------
**  Input:   index  = link index
**           value  = pump speed or valve setting
**           s      = pointer to link status
**           k      = pointer to link setting
**  Output:  none
**  Purpose: sets pump speed or valve setting, adjusting link
**           status and flow when necessary
**----------------------------------------------------------------
*/
{
    const net:Network = pr.network;

    const link:Slink = net.Link[index];
    const t:LinkType = link.Type;

    // For a pump, status is OPEN if speed > 0, CLOSED otherwise
    if (t == LinkType.PUMP)
    {
        k.value= value;
        if (value > 0 && s.status <= StatusType.CLOSED)
        {
            // Check if a re-opened pump needs its flow reset
            resetpumpflow(pr, index);
            s.status= StatusType.OPEN;
        }
        if (value == 0 && s.status > StatusType.CLOSED) s.status = StatusType.CLOSED;
    }

    // For FCV, activate it
    else if (t == LinkType.FCV)
    {
        k.value = value;
        s.status = StatusType.ACTIVE;
    }

    // Open closed control valve with fixed status (setting = MISSING)
    else
    {
        if (k.value == MISSING && s.status <=  StatusType.CLOSED) s.status =  StatusType.OPEN;
        k.value = value;
    }
}


const  demands=(pr:Project)=>
/*
**--------------------------------------------------------------------
**  Input:   none
**  Output:  none
**  Purpose: computes demands at nodes during current time period
**--------------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const hyd:Hydraul = pr.hydraul;
    const time:Times = pr.times;

    let i: number;
    let j: number;
    let n: number;

    let k: number;  
    let p: number;

    let djunc: number;
    let sum: number;

    let demand: Pdemand;

    // Determine total elapsed number of pattern periods
    p = (time.Htime + time.Pstart) / time.Pstep;

    // Update demand at each node according to its assigned pattern
    hyd.Dsystem = 0.0;          // System-wide demand
    for (i = 1; i <= net.Njuncs; i++)
    {
        sum = 0.0;
        for (demand = net.Node[i].D; demand != null; demand = demand.next)
        {
            // pattern period (k) = (elapsed periods) modulus (periods per pattern)
            j = demand.Pat;
            k = p % net.Pattern[j].Length;
            djunc = (demand.Base) * net.Pattern[j].F[k] * hyd.Dmult;
            if (djunc > 0.0) hyd.Dsystem += djunc;
            sum += djunc;
        }
        hyd.NodeDemand[i] = sum;

        // Initialize pressure dependent demand
        hyd.DemandFlow[i] = sum;
    }

    // Update head at fixed grade nodes with time patterns
    for (n = 1; n <= net.Ntanks; n++)
    {
        let tank:Stank = net.Tank[n];
        if (tank.A == 0.0)
        {
            j = tank.Pat;
            if (j > 0)
            {
                k = p %  net.Pattern[j].Length;
                i = tank.Node;
                hyd.NodeHead[i] = net.Node[i].El * net.Pattern[j].F[k];
            }
        }
    }

    // Update status of pumps with utilization patterns
    for (n = 1; n <= net.Npumps; n++)
    {
        let pump:Spump= net.Pump[n];
        j = pump.Upat;
        if (j > 0)
        {
            i = pump.Link;
            k = p % net.Pattern[j].Length;
            setlinksetting(pr, i, net.Pattern[j].F[k], {status:hyd.LinkStatus[i]},
                           {value:hyd.LinkSetting[i]});
        }
    }
}


const controls=(pr:Project)=>
/*
**---------------------------------------------------------------------
**  Input:   none
**  Output:  number of links whose setting changes
**  Purpose: implements simple controls based on time or tank levels
**---------------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const hyd:Hydraul = pr.hydraul;
    const time:Times = pr.times;

    let i: number;
    let k: number;
    let n: number;
    let reset: number;
    let setsum: number;

    let h: number;
    let vplus: number;

    let v1: number;
    let v2: number;

    let k1: number;
    let k2: number;

    let s1: number;  
    let s2: number;

    let link: Slink;      
    let control: Scontrol;

    // Examine each control statement
    setsum = 0;
    for (i=1; i <= net.Ncontrols; i++)
    {
        // Make sure that link is defined
        control = net.Control[i];
        reset = 0;
        if ( (k = control.Link) <= 0) continue;
        link = net.Link[k];

        // Link is controlled by tank level
        if ((n = control.Node) > 0 && n > net.Njuncs)
        {
            h = hyd.NodeHead[n];
            vplus = ABS(hyd.NodeDemand[n]);
            v1 = tankvolume(pr,n - net.Njuncs,h);
            v2 = tankvolume(pr,n - net.Njuncs, control.Grade);
            if (control.Type == ControlType.LOWLEVEL && v1 <= v2 + vplus) reset = 1;
            if (control.Type == ControlType.HILEVEL && v1 >= v2 - vplus)  reset = 1;
        }

        // Link is time-controlled
        if (control.Type == ControlType.TIMER)
        {
            if (control.Time == time.Htime) reset = 1;
        }

        //* Link is time-of-day controlled
        if (control.Type == ControlType.TIMEOFDAY)
        {
            if ((time.Htime + time.Tstart) % SECperDAY == control.Time)
            {
            reset = 1;
            }
        }

        // Update link status & pump speed or valve setting
        if (reset == 1)
        {
            if (hyd.LinkStatus[k] <= StatusType.CLOSED) s1 = StatusType.CLOSED;
            else s1 = StatusType.OPEN;
            s2 = control.Status;
            k1 = hyd.LinkSetting[k];
            k2 = k1;
            if (link.Type > LinkType.PIPE) k2 = control.Setting;
            
            // Check if a re-opened pump needs its flow reset
            if (link.Type == LinkType.PUMP && s1 == StatusType.CLOSED && s2 == StatusType.OPEN)
                resetpumpflow(pr, k);
                
            if (s1 != s2 || k1 != k2)
            {
                hyd.LinkStatus[k] = s2;
                hyd.LinkSetting[k] = k2;
                if (pr.report.Statflag) writecontrolaction(pr,k,i);
                setsum++;
            }
        }
    }
    return setsum;
}


const timestep=(pr:Project)=>
/*
**----------------------------------------------------------------
**  Input:   none
**  Output:  returns time step until next change in hydraulics
**  Purpose: computes time step to advance hydraulic simulation
**----------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const time:Times = pr.times;

    let n: number;
    let t: number;
    let tspv={tstep:0};

    // Normal time step is hydraulic time step
    tspv.tstep = time.Hstep;

    // Revise time step based on time until next demand period
    // (n = next pattern period, t = time till next period)
    n = ((time.Htime + time.Pstart) / time.Pstep) + 1;
    t = n * time.Pstep - time.Htime;
    if (t > 0 && t < tspv.tstep) tspv.tstep = t;

    // Revise time step based on time until next reporting period
    t = time.Rtime - time.Htime;
    if (t > 0 && t < tspv.tstep) tspv.tstep = t;

    // Revise time step based on smallest time to fill or drain a tank
    tanktimestep(pr, tspv);

    // Revise time step based on smallest time to activate a control
    controltimestep(pr, tspv);

    // Evaluate rule-based controls (which will also update tank levels)
    if (net.Nrules > 0) ruletimestep(pr, tspv);
    else tanklevels(pr, tspv.tstep);
    return tspv.tstep;
}


const tanktimestep=(pr:Project, tsp:tsp)=>
/*
**-----------------------------------------------------------------
**  Input:   *tstep = current time step
**  Output:  *tstep = modified current time step
**  Purpose: revises time step based on shortest time to fill or
**           drain a tank
**-----------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const hyd:Hydraul= pr.hydraul;

    let i: number;
    let n: number;
    let tankIdx = 0;

    let h: number;
    let q: number;
    let v: number;

    let t: number;  

    let tank: Stank | null; 

    // Examine each tank
    for (i = 1; i <= net.Ntanks; i++)
    {
        // Skip reservoirs
        tank = net.Tank[i];
        if (tank.A == 0.0) continue;

        // Get current tank grade (h) & inflow (q)
        n = tank.Node;
        h = hyd.NodeHead[n];
        q = hyd.NodeDemand[n];
        if (ABS(q) <= QZERO) continue;

        // Find volume to fill/drain tank
        if      (q > 0.0 && h < tank.Hmax) v = tank.Vmax - tank.V;
        else if (q < 0.0 && h > tank.Hmin) v = tank.Vmin - tank.V;
        else continue;

        // Find time to fill/drain tank
        t = ROUND(v / q);
        if (t > 0 && t < tsp.tstep)
        {
            tsp.tstep = t;
            tankIdx = n;
        }
    }
    return tankIdx;
}


const  controltimestep=(pr:Project, tsp:{tstep:number})=>
/*
**------------------------------------------------------------------
**  Input:   *tstep = current time step
**  Output:  *tstep = modified current time step
**  Purpose: revises time step based on shortest time to activate
**           a simple control
**------------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const hyd:Hydraul= pr.hydraul;

    let i: number;
    let j: number;
    let k: number;
    let n: number;

    let h: number;
    let q: number;
    let v: number;

    let t: number;
    let t1: number;
    let t2: number;

    let link: Slink | null;
    let control: Scontrol | null;


    // Examine each control
    for (i = 1; i <= net.Ncontrols; i++)
    {
        t = 0;
        control = net.Control[i];

        // Control depends on a tank level
        if ( (n = control.Node) > 0)
        {
            // Skip node if not a tank or reservoir
            if ((j = n - net.Njuncs) <= 0) continue;

            // Find current head and flow into tank
            h = hyd.NodeHead[n];
            q = hyd.NodeDemand[n];
            if (ABS(q) <= QZERO) continue;

            // Find time to reach upper or lower control level
           if ( (h < control.Grade && control.Type == ControlType.HILEVEL && q > 0.0)
           ||   (h > control.Grade && control.Type == ControlType.LOWLEVEL && q < 0.0) )
           {
               v = tankvolume(pr, j, control.Grade) - net.Tank[j].V;
               t = ROUND(v/q);
           }
        }

        // Control is based on elapsed time
        if (control.Type == ControlType.TIMER)
        {
            if (control.Time > pr.times.Htime)
            {
                t = control.Time - pr.times.Htime;
            }
        }

        // Control is based on time of day
        if (control.Type == ControlType.TIMEOFDAY)
        {
            t1 = (pr.times.Htime + pr.times.Tstart) % SECperDAY;
            t2 = control.Time;
            if (t2 >= t1) t = t2 - t1;
            else          t = SECperDAY - t1 + t2;
        }

        // Revise the current estimated next time step
        if (t > 0 && t < tsp.tstep)
        {
            // Check if rule actually changes link status or setting
            k = control.Link;
            link = net.Link[k];
            if ( (link.Type > LinkType.PIPE && hyd.LinkSetting[k] != control.Setting)
            ||   (hyd.LinkStatus[k] != control.Status) ) tsp.tstep = t;
        }
    }
}


const  ruletimestep=(pr:Project, tsp:{tstep:number})=>
/*
**--------------------------------------------------------------
**  Input:   *tstep = current time step (sec)
**  Output:  *tstep = modified time step
**  Purpose: updates next time step by checking if any rules
**           will fire before then; also updates tank levels.
**--------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const time:Times =pr.times;

    let tnow: number;  // Start of time interval for rule evaluation
    let tmax: number;  // End of time interval for rule evaluation
    let dt: number;    // Normal time increment for rule evaluation
    let dt1: number;   // Actual time increment for rule evaluation

    // Find interval of time for rule evaluation
    tnow = time.Htime;
    tmax = tnow + tsp.tstep;

    // If no rules, then time increment equals current time step
    if (net.Nrules == 0)
    {
        dt = tsp.tstep;
        dt1 = dt;
    }

    // Otherwise, time increment equals rule evaluation time step and
    // first actual increment equals time until next even multiple of
    // Rulestep occurs.
    else
    {
        dt = time.Rulestep;
        dt1 = time.Rulestep - (tnow % time.Rulestep);
    }

    // Make sure time increment is no larger than current time step
    dt = MIN(dt, tsp.tstep);
    dt1 = MIN(dt1, tsp.tstep);
    if (dt1 == 0) dt1 = dt;

    // Step through time, updating tank levels, until either
    // a rule fires or we reach the end of evaluation period.
    //
    // Note: we are updating the global simulation time (Htime)
    //       here because it is used by functions in RULES.C
    //       to evaluate rules when checkrules() is called.
    //       It is restored to its original value after the
    //       rule evaluation process is completed (see below).
    //       Also note that dt1 will equal dt after the first
    //       time increment is taken.
    //
    do
    {
        time.Htime += dt1;                // Update simulation clock
        tanklevels(pr, dt1);                // Find new tank levels
        if (checkrules(pr, dt1)) break;     // Stop if any rule fires
        dt = MIN(dt, tmax - time.Htime);  // Update time increment
        dt1 = dt;                           // Update actual increment
    } while (dt > 0);                       // Stop if no time left

    // Compute an updated simulation time step (*tstep)
    // and return simulation time to its original value
    tsp.tstep = time.Htime - tnow;
    time.Htime = tnow;
}


const  addenergy=(pr:Project, hstep:number)=>
/*
**-------------------------------------------------------------
**  Input:   hstep = time step (sec)
**  Output:  none
**  Purpose: accumulates pump energy usage
**-------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const hyd:Hydraul = pr.hydraul;
    const time :Times= pr.times;

    let i: number, j: number, k: number;
    let m: number, n: number;

    let c0: number, c: number;        // Energy cost (cost/kWh)
    let f0: number;                   // Energy cost factor
    let dt: number;                   // Time interval (hr)
    let e: number;                    // Pump efficiency (fraction)
    let q: number;                    // Pump flow (cfs)
    let p: number;                    // Pump energy (kW)
    let psum: number = 0.0;           // Total energy (kW)

    let pump:Spump;

    // Determine current time interval in hours
    if (time.Dur == 0) dt = 1.0;
    else if (time.Htime < time.Dur)
    {
        dt =  hstep / 3600.0;
    }
    else dt = 0.0;
    if (dt == 0.0) return;
    n = (time.Htime + time.Pstart) / time.Pstep;

    // Compute default energy cost at current time
    c0 = hyd.Ecost;
    f0 = 1.0;
    if (hyd.Epat > 0)
    {
        m = n % net.Pattern[hyd.Epat].Length;
        f0 = net.Pattern[hyd.Epat].F[m];
    }

    // Examine each pump
    for (j = 1; j <= net.Npumps; j++)
    {
        // Skip closed pumps
        pump = net.Pump[j];
        k = pump.Link;
        if (hyd.LinkStatus[k] <= StatusType.CLOSED) continue;
        q = MAX(QZERO, ABS(hyd.LinkFlow[k]));

        // Find pump-specific energy cost
        if (pump.Ecost > 0.0) c = pump.Ecost;
        else c = c0;
        if ( (i = pump.Epat) > 0)
        {
            m = n % net.Pattern[i].Length;
            c *= net.Pattern[i].F[m];
        }
        else c *= f0;

        // Find pump energy & efficiency
        [p,e]=getenergy(pr, k);
        psum += p;
        
        // Update pump's cumulative statistics
        pump.Energy.TimeOnLine += dt;
        pump.Energy.Efficiency += e * dt;
        pump.Energy.KwHrsPerFlow += p / q * dt;
        pump.Energy.KwHrs += p * dt;
        pump.Energy.MaxKwatts = MAX(pump.Energy.MaxKwatts, p);
        pump.Energy.TotalCost += c * p * dt;
    }

    // Update maximum kw value
    hyd.Emax = MAX(hyd.Emax, psum);
}


const  getenergy=(pr:Project, k:number):[kw:number,eff:number]=>
/*
**----------------------------------------------------------------
**  Input:   k    = link index
**  Output:  *kw  = kwatt energy used
**           *eff = efficiency (pumps only)
**  Purpose: computes flow energy associated with link k
**----------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const hyd:Hydraul = pr.hydraul;
    let i: number;            // efficiency curve index
    let j: number;            // pump index

    let dh: number;           // head across pump (ft)
    let q: number;            // flow through pump (cfs)
    let e: number;            // pump efficiency

    let q4eff: number;        // flow at nominal pump speed of 1.0
    let speed: number;        // current speed setting

    let curve:Scurve;
    const link:Slink = net.Link[k];

    // No energy if link is closed
    if (hyd.LinkStatus[k] <= StatusType.CLOSED)
    {
        return[0.0,0.0]
    }

    // Determine flow and head difference
    q = ABS(hyd.LinkFlow[k]);
    dh = ABS(hyd.NodeHead[link.N1] - hyd.NodeHead[link.N2]);

    // For pumps, find effic. at current flow
    if (link.Type == LinkType.PUMP)
    {
        j = findpump(net, k);
        e = hyd.Epump;
        speed = hyd.LinkSetting[k];
        if ((i = net.Pump[j].Ecurve) > 0)
        {
            q4eff = q / speed * pr.Ucf[FieldType.FLOW];
            curve = net.Curve[i];
            e = interp(curve.Npts,curve.X, curve.Y, q4eff);

            // Sarbu and Borza pump speed adjustment
            e = 100.0 - ((100.0-e) * Math.pow(1.0/speed, 0.1));
        }
        e = MIN(e, 100.0);
        e = MAX(e, 1.0);
        e /= 100.0;
    }
    else e = 1.0;

    // Compute energy
    return[dh * q * hyd.SpGrav / 8.814 / e * KWperHP,e];
    
}


const  tanklevels=(pr:Project, tstep:number)=>
/*
**----------------------------------------------------------------
**  Input:   tstep = current time step
**  Output:  none
**  Purpose: computes new water levels in tanks after current
**           time step
**----------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const hyd:Hydraul = pr.hydraul;

    let i: number;
    let n: number;
    let dv: number;

    for (i = 1; i <= net.Ntanks; i++)
    {
        let tank:Stank= net.Tank[i];
        if (tank.A == 0.0) continue;    // Skip reservoirs

        // Update the tank's volume & water elevation
        n = tank.Node;
        dv = hyd.NodeDemand[n] * tstep;
        tank.V += dv;

        // Check if tank full/empty within next second
        if (tank.V + hyd.NodeDemand[n] >= tank.Vmax)
        {
            tank.V = tank.Vmax;
        }
        else if (tank.V - hyd.NodeDemand[n] <= tank.Vmin)
        {
            tank.V = tank.Vmin;
        }
        hyd.NodeHead[n] = tankgrade(pr, i, tank.V);
    }
}


const tankvolume=(pr:Project,  i:number,  h:number)=>
/*
**--------------------------------------------------------------------
**  Input:   i = tank index
**           h = water elevation in tank
**  Output:  returns water volume in tank
**  Purpose: finds water volume in tank i corresponding to elev. h.
**--------------------------------------------------------------------
*/
{
    const net:Network = pr.network;

    let j: number;
    let y: number;
    let v: number;

    const tank:Stank = net.Tank[i];
    let curve:Scurve;

    // Use level*area if no volume curve
    j = tank.Vcurve;
    if (j == 0) return(tank.Vmin + (h - tank.Hmin) * tank.A);

    // If curve exists, interpolate on h to find volume v
    // remembering that volume curve is in original units.
    else
    {
        curve = net.Curve[j];
        y = (h - net.Node[tank.Node].El) * pr.Ucf[FieldType.HEAD];
        v = interp(curve.Npts, curve.X, curve.Y, y) / pr.Ucf[FieldType.VOLUME];
        return v;
    }
}


const tankgrade=(pr:Project, i:number,  v:number)=>
/*
**-------------------------------------------------------------------
**  Input:   i = tank index
**           v = volume in tank
**  Output:  returns water level in tank
**  Purpose: finds water level in tank i corresponding to volume v.
**-------------------------------------------------------------------
*/
{
    const net:Network = pr.network;

    let j: number;
    let y: number;
    let h: number;

    let tank:Stank= net.Tank[i];

    // Use area if no volume curve
    j = tank.Vcurve;
    if (j == 0) return(tank.Hmin + (v - tank.Vmin) / tank.A);

    // If curve exists, interpolate on volume (originally the Y-variable
    // but used here as the X-variable) to find new level above bottom.
    // Remember that volume curve is stored in original units.
    else
    {
        let curve:Scurve = net.Curve[j];
        y = interp(curve.Npts, curve.Y, curve.X, v * pr.Ucf[FieldType.VOLUME]);
        h = net.Node[tank.Node].El + y / pr.Ucf[FieldType.HEAD];
        return h;
    }
}

const resetpumpflow=(pr:Project, i:number)=>
/*
**-------------------------------------------------------------------
**  Input:   i = link index
**  Output:  none
**  Purpose: resets flow in a constant HP pump to its initial value.
**-------------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const pump:Spump = net.Pump[findpump(net, i)];
    if (pump.Ptype == PumpType.CONST_HP)
        pr.hydraul.LinkFlow[i] = pump.Q0; 
}

