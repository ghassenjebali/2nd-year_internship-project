import { Hydraul, Network, Outfile, Parser, Project, Quality, REAL4,INT4, Times, FieldType, LPSperCFS, GPMperCFS, UnitsType, LinkType, SQR, StatusType, MISSING, Spump } from "./types.h";
import { avgqual} from './quality';
const savenetdata = (pr: Project): number => {
/*
**---------------------------------------------------------------
**   Input:   none
**   Output:  returns error code
**   Purpose: saves input data in original units to binary
**            output file using fixed-sized (4-byte) records
**---------------------------------------------------------------
*/
    let net: Network = pr.network;
    let out: Outfile = pr.outfile;
    let rpt: Report = pr.report;
    let qual: Quality = pr.quality;
    let parser: Parser = pr.parser;
    let time: Times = pr.times;

    let i: number, nmax: number;
    let errcode: number = 0;
    let ibuf: INT4[];
    let x: REAL4[];
    let node: Snode;
    let outFile: FILE = out.OutFile;

    // Allocate buffer arrays
    nmax = Math.max(net.Nnodes, net.Nlinks) + 1;
    nmax = Math.max(nmax, 15);
    // In TypeScript, we use arrays. `calloc` initializes to zero, so `fill(0)` is appropriate.
    ibuf = new Array<INT4>(nmax).fill(0);
    x = new Array<REAL4>(nmax).fill(0);

    // MEMCHECK and ERRCODE are C macros/functions. In TS, we'd handle errors differently,
    // e.g., by throwing exceptions or returning specific error objects.
    // For now, we'll assume allocation success.

    // Write prolog section of binary output file
    if (!errcode)
    {
        // Write integer variables to outFile
        ibuf[0] = MAGICNUMBER as INT4;
        ibuf[1] = 20012 as INT4;  // keep version at 2.00.12 so that GUI will run
        ibuf[2] = net.Nnodes as INT4;
        ibuf[3] = net.Ntanks as INT4;
        ibuf[4] = net.Nlinks as INT4;
        ibuf[5] = net.Npumps as INT4;
        ibuf[6] = net.Nvalves as INT4;
        ibuf[7] = qual.Qualflag as INT4;
        ibuf[8] = qual.TraceNode as INT4;
        ibuf[9] = parser.Flowflag as INT4;
        ibuf[10] = parser.Pressflag as INT4;
        ibuf[11] = rpt.Tstatflag as INT4;
        ibuf[12] = time.Rstart as INT4;
        ibuf[13] = time.Rstep as INT4;
        ibuf[14] = time.Dur as INT4;
        // fwrite needs to be replaced by a TypeScript equivalent for writing binary data.
        // This is a conceptual translation.
        // fwrite(ibuf, sizeof(INT4), 15, outFile);
        console.log('Writing integer variables to outFile:', ibuf.slice(0, 15));

        // Write string variables to outFile
        // fwrite(pr.Title[0], sizeof(char), TITLELEN + 1, outFile);
        // fwrite(pr.Title[1], sizeof(char), TITLELEN + 1, outFile);
        // fwrite(pr.Title[2], sizeof(char), TITLELEN + 1, outFile);
        // fwrite(parser.InpFname, sizeof(char), MAXFNAME + 1, outFile);
        // fwrite(rpt.Rpt2Fname, sizeof(char), MAXFNAME + 1, outFile);
        // fwrite(qual.ChemName, sizeof(char), MAXID + 1, outFile);
        // fwrite(rpt.Field[QUALITY].Units, sizeof(char), MAXID + 1, outFile);
        console.log('Writing string variables to outFile');

        // Write node ID information to outFile
        for (i = 1; i <= net.Nnodes; i++)
        {
            node = net.Node[i];
            // fwrite(node.ID, MAXID + 1, 1, outFile);
            console.log(`Writing node ID ${node.ID}`);
        }

        // Write link information to outFile
        // (Note: first transfer values to buffer array,
        // then fwrite buffer array at offset of 1 )
        for (i = 1; i <= net.Nlinks; i++)
        {
            // fwrite(net.Link[i].ID, MAXID + 1, 1, outFile);
            console.log(`Writing link ID ${net.Link[i].ID}`);
        }

        for (i = 1; i <= net.Nlinks; i++) ibuf[i] = net.Link[i].N1 as INT4;
        // fwrite(ibuf + 1, sizeof(INT4), net.Nlinks, outFile);
        console.log('Writing link N1s:', ibuf.slice(1, net.Nlinks + 1));

        for (i = 1; i <= net.Nlinks; i++) ibuf[i] = net.Link[i].N2 as INT4;
        // fwrite(ibuf + 1, sizeof(INT4), net.Nlinks, outFile);
        console.log('Writing link N2s:', ibuf.slice(1, net.Nlinks + 1));

        for (i = 1; i <= net.Nlinks; i++) ibuf[i] = net.Link[i].Type as INT4;
        // fwrite(ibuf + 1, sizeof(INT4), net.Nlinks, outFile);
        console.log('Writing link Types:', ibuf.slice(1, net.Nlinks + 1));

        // Write tank information to outFile
        for (i = 1; i <= net.Ntanks; i++) ibuf[i] = net.Tank[i].Node as INT4;
        // fwrite(ibuf + 1, sizeof(INT4), net.Ntanks, outFile);
        console.log('Writing tank Nodes:', ibuf.slice(1, net.Ntanks + 1));

        for (i = 1; i <= net.Ntanks; i++) x[i] = net.Tank[i].A as REAL4;
        f_save(x, net.Ntanks, outFile);

        // Save node elevations to outFile
        for (i = 1; i <= net.Nnodes; i++)
        {
            x[i] = (net.Node[i].El * pr.Ucf[FieldType.ELEV]) as REAL4;
        }
        f_save(x, net.Nnodes, outFile);

        // Save link lengths & diameters to outFile
        for (i = 1; i <= net.Nlinks; i++)
        {
            x[i] = (net.Link[i].Len * pr.Ucf[FieldType.ELEV]) as REAL4;
        }
        f_save(x, net.Nlinks, outFile);

        for (i = 1; i <= net.Nlinks; i++)
        {
            if (net.Link[i].Type != LinkType.PUMP)
            {
                x[i] = (net.Link[i].Diam * pr.Ucf[FieldType.DIAM]) as REAL4;
            }
            else x[i] = 0.0 as REAL4;
        }
        if (f_save(x, net.Nlinks, outFile) < net.Nlinks) errcode = 308;
    }

    // Free memory used for buffer arrays
    // In TypeScript, garbage collection handles memory, so no explicit free.
    // free(ibuf);
    // free(x);
    return errcode;
};

const savehyd = (pr: Project, htime: number[]): number => {
/*
**--------------------------------------------------------------
**   Input:   *htime   = current time
**   Output:  returns error code
**   Purpose: saves current hydraulic solution to file HydFile
**            in binary format
**--------------------------------------------------------------
*/
    let net: Network = pr.network;
    let out: Outfile = pr.outfile;
    let hyd: Hydraul = pr.hydraul;

    let i: number;
    let t: INT4;
    let errcode: number = 0;
    let x: REAL4[];
    let HydFile: FILE = out.HydFile;

    x = new Array<REAL4>(Math.max(net.Nnodes, net.Nlinks) + 1).fill(0);
    if (x == null) return 101;

    // Save current time (htime)
    t = htime[0] as INT4;
    // fwrite(&t, sizeof(INT4), 1, HydFile);
    console.log(`Saving current time: ${t}`);

    // Save current nodal demands (D)
    for (i = 1; i <= net.Nnodes; i++) x[i] = hyd.NodeDemand[i] as REAL4;
    // fwrite(x + 1, sizeof(REAL4), net.Nnodes, HydFile);
    f_save(x, net.Nnodes, HydFile);

    // Save current nodal heads
    for (i = 1; i <= net.Nnodes; i++) x[i] = hyd.NodeHead[i] as REAL4;
    // fwrite(x + 1, sizeof(REAL4), net.Nnodes, HydFile);
    f_save(x, net.Nnodes, HydFile);

    // Force flow in closed links to be zero then save flows
    for (i = 1; i <= net.Nlinks; i++)
    {
        if (hyd.LinkStatus[i] <= StatusType.CLOSED) x[i] = 0.0 as REAL4;
        else x[i] = hyd.LinkFlow[i] as REAL4;
    }
    // fwrite(x + 1, sizeof(REAL4), net.Nlinks, HydFile);
    f_save(x, net.Nlinks, HydFile);

    // Save link status
    for (i = 1; i <= net.Nlinks; i++) x[i] = hyd.LinkStatus[i] as REAL4;
    // fwrite(x + 1, sizeof(REAL4), net.Nlinks, HydFile);
    f_save(x, net.Nlinks, HydFile);

    // Save link settings & check for successful write-to-disk
    // (We assume that if any of the previous fwrites failed,
    // then this one will also fail.)
    for (i = 1; i <= net.Nlinks; i++) x[i] = hyd.LinkSetting[i] as REAL4;
    if (f_save(x, net.Nlinks, HydFile) < net.Nlinks) errcode = 308;
    // free(x);
    // fflush(HydFile); // fflush is for C file streams, not directly applicable in TS
    return errcode;
};

const savehydstep = (pr: Project, hydstep: number[]): number => {
/*
**--------------------------------------------------------------
**   Input:   *hydstep = next time step
**   Output:  returns error code
**   Purpose: saves next hydraulic timestep to file HydFile
**            in binary format
**--------------------------------------------------------------
*/
    let out: Outfile = pr.outfile;

    let t: INT4;
    let errcode: number = 0;

    t = hydstep[0] as INT4;
    // if (fwrite(&t, sizeof(INT4), 1, out.HydFile) < 1) errcode = 308;
    console.log(`Saving hydraulic step: ${t}`);
    if (t == 0) console.log('Writing EOFMARK'); // fputc(EOFMARK, out.HydFile);
    // fflush(out.HydFile);
    return errcode;
};

const saveenergy = (pr: Project): number => {
/*
**--------------------------------------------------------------
**   Input:   none
**   Output:  returns error code
**   Purpose: saves energy usage by each pump to outFile
**            in binary format
**--------------------------------------------------------------
*/
    let net: Network = pr.network;
    let hyd: Hydraul = pr.hydraul;
    let out: Outfile = pr.outfile;
    let parser: Parser = pr.parser;
    let time: Times = pr.times;

    let i: number;
    let index: INT4;
    let x: REAL4[] = new Array<REAL4>(6); // work array
    let hdur: number;               // total simulation duration in hours
    let t: number;                  // total pumping time duration
    let pump: Spump;
    let outFile: FILE = out.OutFile;

    hdur = time.Dur / 3600.0;
    for (i = 1; i <= net.Npumps; i++)
    {
        pump = net.Pump[i];
        if (hdur == 0.0) pump.Energy.TotalCost *= 24.0;
        else
        {
            // ... convert total hrs. online to fraction of total time online
            t = pump.Energy.TimeOnLine;  //currently holds total hrs. online
            pump.Energy.TimeOnLine = t / hdur;

            // ... convert cumulative values to time-averaged ones
            if (t > 0.0)
            {
                pump.Energy.Efficiency /= t;
                pump.Energy.KwHrsPerFlow /= t;
                pump.Energy.KwHrs /= t;
            }

            // ... convert total cost to cost per day
            pump.Energy.TotalCost *= 24.0 / hdur;
        }

        // ... express time online and avg. efficiency as percentages
        pump.Energy.TimeOnLine *= 100.0;
        pump.Energy.Efficiency *= 100.0;

        // ... compute KWH per Million Gallons or per Cubic Meter
        if (parser.Unitsflag ==  UnitsType.SI)
        {
            pump.Energy.KwHrsPerFlow *= (1000. / LPSperCFS / 3600.);
        }
        else pump.Energy.KwHrsPerFlow *= (1.0e6 / GPMperCFS / 60.);

        // ... save energy stats to REAL4 work array
        x[0] = pump.Energy.TimeOnLine as REAL4;
        x[1] = pump.Energy.Efficiency as REAL4;
        x[2] = pump.Energy.KwHrsPerFlow as REAL4;
        x[3] = pump.Energy.KwHrs as REAL4;
        x[4] = pump.Energy.MaxKwatts as REAL4;
        x[5] = pump.Energy.TotalCost as REAL4;

        // ... save energy results to output file
        index = pump.Link as INT4;
        // if (fwrite(&index, sizeof(INT4), 1, outFile) < 1) return 308;
        // if (fwrite(x, sizeof(REAL4), 6, outFile) < 6) return 308;
        console.log(`Saving energy for pump link ${index}:`, x);
    }

    // ... compute and save demand charge
    hyd.Emax = hyd.Emax * hyd.Dcost;
    x[0] = hyd.Emax as REAL4;
    // if (fwrite(&x[0], sizeof(REAL4), 1, outFile) < 1) return 308;
    console.log(`Saving demand charge: ${x[0]}`);
    return (0);
};

const readhyd = (pr: Project, hydtime: number[]): number => {
/*
**--------------------------------------------------------------
**   Input:   none
**   Output:  *hydtime = time of hydraulic solution
**   Returns: 1 if successful, 0 if not
**   Purpose: reads hydraulic solution from file HydFile
**
**   NOTE: A hydraulic solution consists of the current time
**         (hydtime), nodal demands (D) and heads (H), link
**         flows (Q), link status (S), and link settings (K).
**--------------------------------------------------------------
*/
    let net: Network = pr.network;
    let hyd: Hydraul = pr.hydraul;
    let out: Outfile = pr.outfile;

    let i: number;
    let t: INT4;
    let result: number = 1;
    let x: REAL4[];
    let HydFile: FILE = out.HydFile;

    x = new Array<REAL4>(Math.max(net.Nnodes, net.Nlinks) + 1).fill(0);
    if (x == null) return 0;

    // if (fread(&t, sizeof(INT4), 1, HydFile) < 1) result = 0;
    t = 0 as INT4; // Placeholder for read value
    hydtime[0] = t;

    if (f_read(x, net.Nnodes, HydFile) < net.Nnodes) result = 0;
    else for (i = 1; i <= net.Nnodes; i++) hyd.NodeDemand[i] = x[i];

    if (f_read(x, net.Nnodes, HydFile) < net.Nnodes) result = 0;
    else for (i = 1; i <= net.Nnodes; i++) hyd.NodeHead[i] = x[i];

    if (f_read(x, net.Nlinks, HydFile) < net.Nlinks) result = 0;
    else for (i = 1; i <= net.Nlinks; i++) hyd.LinkFlow[i] = x[i];

    if (f_read(x, net.Nlinks, HydFile) < net.Nlinks) result = 0;
    else for (i = 1; i <= net.Nlinks; i++) hyd.LinkStatus[i] = x[i] as any; // Assuming char can be number

    if (f_read(x, net.Nlinks, HydFile) < net.Nlinks) result = 0;
    else for (i = 1; i <= net.Nlinks; i++) hyd.LinkSetting[i] = x[i];

    // free(x);
    return result;
};

const readhydstep = (pr: Project, hydstep: number[]): number => {
/*
**--------------------------------------------------------------
**   Input:   none
**   Output:  *hydstep = next hydraulic time step (sec)
**   Returns: 1 if successful, 0 if not
**   Purpose: reads hydraulic time step from file HydFile
**--------------------------------------------------------------
*/
    let hydFile: FILE = pr.outfile.HydFile;
    let t: INT4;

    // if (fread(&t, sizeof(INT4), 1, hydFile) < 1) return 0;
    t = 0 as INT4; // Placeholder for read value
    hydstep[0] = t;
    return 1;
};

const saveoutput = (pr: Project): number => {
/*
**--------------------------------------------------------------
**   Input:   none
**   Output:  returns error code
**   Purpose: writes simulation results to output file
**--------------------------------------------------------------
*/
    let net: Network = pr.network;

    let j: number;
    let errcode: number = 0;
    let x: REAL4[];

    x = new Array<REAL4>(Math.max(net.Nnodes, net.Nlinks) + 1).fill(0);
    if (x == null) return 101;

    // Write out node results, then link results
    for (j = FieldType.DEMAND; j <= FieldType.QUALITY; j++) {
        let result = nodeoutput(pr, j, x, pr.Ucf[j]);
        if (result !== 0) errcode = result;
    }
    for (j = FieldType.FLOW; j <= FieldType.FRICTION; j++) {
        let result = linkoutput(pr, j, x, pr.Ucf[j]);
        if (result !== 0) errcode = result;
    }
    // free(x);
    return errcode;
};
const nodeoutput = (pr: Project, j: number, x: REAL4[], ucf: number): number => {
/*
**--------------------------------------------------------------
**   Input:   j   = type of node variable
**            *x  = buffer for node values
**            ucf = units conversion factor
**   Output:  returns error code
**   Purpose: writes results for node variable j to output file
**-----------------------------------------------------------------
*/
    let net: Network = pr.network;
    let hyd: Hydraul = pr.hydraul;
    let qual: Quality = pr.quality;
    let out: Outfile = pr.outfile;

    let i: number;
    let outFile: FILE = out.TmpOutFile;

    // Load computed results (in proper units) into buffer x
    switch (j)
    {
      case FieldType.DEMAND:
        for (i = 1; i <= net.Nnodes; i++)
        {
            x[i] = (hyd.NodeDemand[i] * ucf) as REAL4;
        }
        break;

      case FieldType.HEAD:
        for (i = 1; i <= net.Nnodes; i++)
        {
            x[i] = (hyd.NodeHead[i] * ucf) as REAL4;
        }
        break;

      case FieldType.PRESSURE:
        for (i = 1; i <= net.Nnodes; i++)
        {
            x[i] = ((hyd.NodeHead[i] - net.Node[i].El) * ucf) as REAL4;
        }
        break;

      case FieldType.QUALITY:
        for (i = 1; i <= net.Nnodes; i++)
        {
            x[i] = (qual.NodeQual[i] * ucf) as REAL4;
        }
    }

    // Write x[1] to x[net.Nnodes] to output file
    if (f_save(x, net.Nnodes, outFile) < net.Nnodes) return 308;
    return 0;
};

const linkoutput = (pr: Project, j: number, x: REAL4[], ucf: number): number => {
/*
**----------------------------------------------------------------
**   Input:   j   = type of link variable
**            *x  = buffer for link values
**            ucf = units conversion factor
**   Output:  returns error code
**   Purpose: writes results for link variable j to output file
**----------------------------------------------------------------
*/
    let net: Network = pr.network;
    let hyd: Hydraul = pr.hydraul;
    let qual: Quality = pr.quality;
    let out: Outfile = pr.outfile;

    let i: number;
    let a: number, h: number, q: number, f: number, setting: number;
    let outFile: FILE = out.TmpOutFile;

    // Load computed results (in proper units) into buffer x
    switch (j)
    {
      case FieldType.FLOW:
        for (i = 1; i <= net.Nlinks; i++)
        {
            x[i] = (hyd.LinkFlow[i] * ucf) as REAL4;
        }
        break;

      case FieldType.VELOCITY:
        for (i = 1; i <= net.Nlinks; i++)
        {
            if (net.Link[i].Type == LinkType.PUMP) x[i] = 0.0 as REAL4;
            else
            {
                q = Math.abs(hyd.LinkFlow[i]);
                a = Math.PI * SQR(net.Link[i].Diam) / 4.0;
                x[i] = (q / a * ucf) as REAL4;
            }
        }
        break;

      case FieldType.HEADLOSS:
        for (i = 1; i <= net.Nlinks; i++)
        {
            if (hyd.LinkStatus[i] <= StatusType.CLOSED) x[i] = 0.0 as REAL4;
            else
            {
                h = hyd.NodeHead[net.Link[i].N1] -
                    hyd.NodeHead[net.Link[i].N2];
                if (net.Link[i].Type != LinkType.PUMP) h = Math.abs(h);
                if (net.Link[i].Type <= LinkType.PIPE)
                {
                    x[i] = (1000.0 * h / net.Link[i].Len) as REAL4;
                }
                else x[i] = (h * ucf) as REAL4;
            }
        }
        break;

      case FieldType.LINKQUAL:
        for (i = 1; i <= net.Nlinks; i++)
        {
            x[i] = (avgqual(pr,i) * ucf) as REAL4;
        }
        break;

      case FieldType.STATUS:
        for (i = 1; i <= net.Nlinks; i++)
        {
            x[i] = hyd.LinkStatus[i] as REAL4;
        }
        break;

      case FieldType.SETTING:
        for (i = 1; i <= net.Nlinks; i++)
        {
           setting = hyd.LinkSetting[i];
            if (setting != MISSING) switch (net.Link[i].Type)
            {
              case LinkType.CVPIPE:
              case LinkType.PIPE:
                x[i] = (REAL4)setting; 
                break;
              case LinkType.PUMP:
                x[i] = (REAL4)setting; break;
              case LinkType.PRV:
              case LinkType.PSV:
              case LinkType.PBV:
                x[i] = (REAL4)(setting * pr.Ucf[FieldType.PRESSURE]); break;
              case LinkType.FCV:
                x[i] = (REAL4)(setting * pr.Ucf[FieldType.FLOW]); break;
              case LinkType.TCV:
                x[i] = (REAL4)setting; break;
              default: x[i] = 0.0f;
            }
            else x[i] = 0.0;
        }
        break;

      case FieldType.REACTRATE:
        for (i = 1; i <= net.Nlinks; i++)
        {
            x[i] = (qual.LinkReact[i] * ucf) as REAL4;
        }
        break;

      case FieldType.FRICTION:
        for (i = 1; i <= net.Nlinks; i++)
        {
            x[i] = (hyd.LinkFricloss[i] * ucf) as REAL4;
        }
        break;
    }

    // Write x[1] to x[net.Nlinks] to output file
    if (f_save(x, net.Nlinks, outFile) < net.Nlinks) return 308;
    return 0;
};
const savefinaloutput=(pr:Project)=>
/*
**--------------------------------------------------------------
**  Input:   none
**  Output:  returns error code
**  Purpose: saves time series statistics, reaction rates &
**            epilog to output file.
**--------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const out:Outfile = pr.outfile;
    const rpt:Report = pr.report;
    const qual:Quality = pr.quality;

    let errcode = 0;
    let x:REAL4[];
    let outFile:FILE = out.OutFile;

    // Save time series statistic if computed
    if (rpt.Tstatflag != SERIES && out.TmpOutFile !=null)
    {
        x = (REAL4 *)calloc(MAX(net.Nnodes, net.Nlinks) + 1, sizeof(REAL4));
        if (x == NULL) return 101;
        ERRCODE(savetimestat(pr, x, NODEHDR));
        ERRCODE(savetimestat(pr, x, LINKHDR));
        if (!errcode) rpt.Nperiods = 1;
        fclose(out->TmpOutFile);
        out->TmpOutFile = NULL;
        free(x);
    }

    // Save avg. reaction rates & file epilog
    if (outFile != null)
    {
        ERRCODE(savenetreacts(pr, qual.Wbulk, qual.Wwall, qual.Wtank,
                              qual.Wsource));
        ERRCODE(saveepilog(pr));
    }
    return errcode;
}







