/*
 ******************************************************************************
 Project:      OWA EPANET
 Version:      2.2
 Module:       project.c
 Description:  project data management routines
 Authors:      see AUTHORS
 Copyright:    see AUTHORS
 License:      see LICENSE
 Last Updated: 11/15/2019
 ******************************************************************************
*/
const NOTFOUND=0;
import {Snode,Slink,Pdemand,Pvertices,Stank,MixType,Spump,Senergy,Svalve,Scontrol,StatusType,ControlType,Project,Network, Padjlist, Spremise, Saction,ObjectType,LinkType,Psource,PumpType,FieldType,Scurve, HydFiletype, StatisticType  } from './types.h/index'
import {hashtable_find} from './hash'
export function createDefaultSnode(): Snode {
        return {
            
              ID: "",  // node ID
              X: 0,  // x-coordinate
              Y: 0,  // y-coordinate
              El: 0,// elevation
              D: null,// demand pointer
              S: null, // source pointer
              C0: 0,  // initial quality
              Ke: 0,// emitter coeff.
              Rpt: 0,// reporting flag
              ResultIndex: 0,// saved result index
              Type: 0,// node type
              Comment: "",// node comment
            
        };
}
export function createDefaultSlink(): Slink {
        return {
            
               ID: "",// link ID
               N1: 0,// start node index
               N2: 0, // end node index
               Diam: 0, // diameter
               Len: 0,// length
               Kc: 0,// roughness
               Km: 0,  // minor loss coeff.
               Kb: 0, // bulk react. coeff.
               Kw: 0,// wall react. coef.
               R: 0, // flow resistance
               Rc: 0, // reaction coeff.
               Type: 0,// link type
               Status: 0,// initial status
               Vertices:  null,// internal vertex coordinates
               Rpt: 0, // reporting flag
               ResultIndex: 0,// saved result index
               Comment: "",// link comment
            
        };
}
export function createDefaultStank(): Stank {
        return {
            
                Node: 0,
                A: 0,
                Hmin: 0,
                Hmax: 0,
                H0: 0,
                Vmin: 0,
                Vmax: 0,
                V0: 0,
                Kb: 0,
                V: 0,
                C: 0,
                Pat: 0,
                Vcurve: 0,
                MixModel: MixType.MIX1, // Default mixing model
                V1max: 0,
                CanOverflow: 0
            
        };
}
export function createDefaultSenergy(): Senergy {
  return {
        TimeOnLine:0, 
        Efficiency:0,
        KwHrsPerFlow:0,
        KwHrs:0,
        MaxKwatts:0,
        TotalCost:0,
  };
}

export function createDefaultSpump():Spump{
        return{
            Link: 0,
            Ptype: 0,
            Q0: 0,
            Qmax: 0,
            Hmax: 0,
            H0: 0,
            R: 0,
            N: 0,
            Hcurve: 0,
            Ecurve: 0,
            Upat: 0,
            Epat: 0,
            Ecost: 0,
            Energy: createDefaultSenergy(),
        }
}
export function createDefaultSvalve():Svalve{
        return{
            Link:0,
        }
}
export function createDefaultScontrol():Scontrol{
       return{
             Link:0,// link index
             Node:0,// control node index
             Time:0, // control time
             Grade:0, // control grade
             Setting:0,// new link setting
             Status: StatusType.XHEAD,// new link status
             Type: ControlType.LOWLEVEL, // control type
       }
}
function createAdjlistArray(size: number): Padjlist[] {
    return Array.from({ length: size + 1 }, () => null);
}

const openfiles=(pr:Project, f1:string, f2:string, f3:string)=>
/*----------------------------------------------------------------
**  Input:   f1 = pointer to name of input file
**           f2 = pointer to name of report file
**           f3 = pointer to name of binary output file
**  Output:  none
**  Returns: error code
**  Purpose: opens input & report files
**----------------------------------------------------------------
*/
{
    // Initialize file pointers to NULL
    pr.parser.InFile = null;
    pr.report.RptFile = null;
    pr.outfile.OutFile = null;
    pr.outfile.HydFile = null;
    pr.outfile.TmpOutFile = null;

    // Save file names
    // strncpy(pr.parser.InpFname, f1, MAXFNAME);
    // strncpy(pr.report.Rpt1Fname, f2, MAXFNAME);
    // strncpy(pr.outfile.OutFname, f3, MAXFNAME);
    if (f3) pr.outfile.Outflag =  HydFiletype.SAVE;
    else
    {
        pr.outfile.Outflag = HydFiletype.SCRATCH;
        pr.outfile.OutFname=pr.TmpOutFname;
    }

    // Check that file names are not identical
    if (f1.length > 0 && (f1 === f2 || f1 === f3)) return 301;
    if (f3.length > 0 && f2 === f3) return 301;

    // Attempt to open input and report files
    if (f1.length> 0)
    {
        if ((pr.parser.InFile = fopen(f1, "rt")) == n) return 302;
    }
    if (f2.length == 0) pr.report.RptFile = stdout;
    else
    {
        pr.report.RptFile = fopen(f2, "wt");
        if (pr.report.RptFile == null) return 303;
    }
    writelogo(pr);
    return 0;
}

const openhydfile=(pr:Project)=>
/*----------------------------------------------------------------
** Input:   none
** Output:  none
** Returns: error code
** Purpose: opens file that saves hydraulics solution
**----------------------------------------------------------------
*/
{
    const  Nnodes:number = pr.network.Nnodes;
    const  Ntanks:number = pr.network.Ntanks;
    const  Nlinks:number = pr.network.Nlinks;
    const  Nvalve:number = pr.network.Nvalves;
    const  Npumps:number = pr.network.Npumps;

    INT4 nsize[6]; // Temporary array
    INT4 magic;
    INT4 version;
    int errcode = 0;

    // If HydFile currently open, then close it if its not a scratch file
    if (pr.outfile.HydFile != null)
    {
        if (pr.outfile.Hydflag == HydFiletype.SCRATCH) return 0;
        fclose(pr.outfile.HydFile);
        pr.outfile.HydFile =null;
    }

    // Use Hydflag to determine the type of hydraulics file to use.
    // Write error message if the file cannot be opened.
    pr.outfile.HydFile = null;
    switch (pr.outfile.Hydflag)
    {
      case HydFiletype.SCRATCH:
        pr.outfile.HydFname= pr.TmpHydFname;
        pr.outfile.HydFile = fopen(pr.outfile.HydFname, "w+b");
        break;
      case HydFiletype.SAVE:
        pr.outfile.HydFile = fopen(pr.outfile.HydFname, "w+b");
        break;
      case  HydFiletype.USE:
        pr.outfile.HydFile = fopen(pr.outfile.HydFname, "rb");
        break;
    }
    if (pr.outfile.HydFile == null) return 305;

    // If a previous hydraulics solution is not being used, then
    // save the current network size parameters to the file.
    if (pr.outfile.Hydflag !=  HydFiletype.USE)
    {
        magic = MAGICNUMBER;
        version = ENGINE_VERSION;
        nsize[0] = Nnodes;
        nsize[1] = Nlinks;
        nsize[2] = Ntanks;
        nsize[3] = Npumps;
        nsize[4] = Nvalves;
        nsize[5] = (int)pr.times.Dur;
        fwrite(&magic, sizeof(INT4), 1, pr.outfile.HydFile);
        fwrite(&version, sizeof(INT4), 1, pr.outfile.HydFile);
        fwrite(nsize, sizeof(INT4), 6, pr.outfile.HydFile);
    }

    // If a previous hydraulics solution is being used, then
    // make sure its network size parameters match those of
    // the current network
    if (pr.outfile.Hydflag ==  HydFiletype.USE)
    {
        fread(&magic, sizeof(INT4), 1, pr.outfile.HydFile);
        if (magic != MAGICNUMBER) return 306;
        fread(&version, sizeof(INT4), 1, pr.outfile.HydFile);
        if (version != ENGINE_VERSION) return 306;
        if (fread(nsize, sizeof(INT4), 6, pr.outfile.HydFile) < 6) return 306;
        if (nsize[0] != Nnodes || nsize[1] != Nlinks || nsize[2] != Ntanks ||
            nsize[3] != Npumps || nsize[4] != Nvalves ||
            nsize[5] != pr.times.Dur
           ) return 306;
        pr.outfile.SaveHflag = 1;
    }

    // Save current position in hydraulics file
    // where storage of hydraulic results begins
    pr.outfile.HydOffset = ftell(pr.outfile.HydFile);
    return errcode;
}

const openoutfile=(pr:Project)=>
/*----------------------------------------------------------------
**  Input:   none
**  Output:  none
**  Returns: error code
**  Purpose: opens binary output file.
**----------------------------------------------------------------
*/
{
    let errcode:number = 0;

    // Close output file if already opened
    closeoutfile(pr);

    // Try to open binary output file
    pr.outfile.OutFile = fopen(pr.outfile.OutFname, "w+b");
    if (pr.outfile.OutFile == null) return 304;

    // Save basic network data & energy usage results
    ERRCODE(savenetdata(pr));
    pr.outfile.OutOffset1 = ftell(pr.outfile.OutFile);
    ERRCODE(saveenergy(pr));
    pr.outfile.OutOffset2 = ftell(pr.outfile.OutFile);

    // Open temporary file if computing time series statistic
    if (!errcode)
    {
        if (pr.report.Tstatflag !=  StatisticType.SERIES)
        {
            pr.outfile.TmpOutFile = fopen(pr.TmpStatFname, "w+b");
            if (pr.outfile.TmpOutFile == null) errcode = 304;
        }
        else pr.outfile.TmpOutFile = pr.outfile.OutFile;
    }
    return errcode;
}

const closeoutfile=(pr:Project)=>
/*----------------------------------------------------------------
**  Input:   none
**  Output:  none
**  Purpose: closes binary output file.
**----------------------------------------------------------------
*/
{
    if (pr.outfile.TmpOutFile != pr.outfile.OutFile)
    {
        if (pr.outfile.TmpOutFile != null)
        {
            fclose(pr.outfile.TmpOutFile);
            pr.outfile.TmpOutFile = null;
        }
    }
    if (pr.outfile.OutFile != null)
    {
        if (pr.outfile.OutFile == pr.outfile.TmpOutFile)
        {
            pr.outfile.TmpOutFile = null;
        }
        fclose(pr.outfile.OutFile);
        pr.outfile.OutFile = null;
    }
}

const initpointers=(pr:Project)=>
/*----------------------------------------------------------------
**  Input:   none
**  Output:  none
**  Purpose: initializes data array pointers to NULL
**----------------------------------------------------------------
*/
{
    const nw = pr.network;
    nw.Nnodes = 0;
    nw.Ntanks = 0;
    nw.Njuncs = 0;
    nw.Nlinks = 0;
    nw.Npipes = 0;
    nw.Npumps = 0;
    nw.Nvalves = 0;
    nw.Ncontrols = 0;
    nw.Nrules = 0;
    nw.Npats = 0;
    nw.Ncurves = 0;

    pr.hydraul.NodeDemand =null;
    pr.hydraul.NodeHead =null;
    pr.hydraul.LinkFlow =null;
    pr.hydraul.LinkStatus =null;
    pr.hydraul.LinkSetting =null;
    pr.hydraul.OldStatus =null;
    pr.hydraul.P =null;
    pr.hydraul.Y =null;
    pr.hydraul.Xflow =null;

    pr.quality.NodeQual =null;
    pr.quality.PipeRateCoeff =null;

    pr.network.Node =null;
    pr.network.Link =null;
    pr.network.Tank =null;
    pr.network.Pump =null;
    pr.network.Valve =null;
    pr.network.Pattern =null;
    pr.network.Curve =null;
    pr.network.Control =null;
    pr.network.Adjlist =null;
    pr.network.NodeHashTable =null;
    pr.network.LinkHashTable =null;

    pr.hydraul.smatrix.Aii =null;
    pr.hydraul.smatrix.Aij =null;
    pr.hydraul.smatrix.F =null;
    pr.hydraul.smatrix.Order =null;
    pr.hydraul.smatrix.Row =null;
    pr.hydraul.smatrix.Ndx =null;
    pr.hydraul.smatrix.XLNZ =null;
    pr.hydraul.smatrix.NZSUB =null;
    pr.hydraul.smatrix.LNZ =null;

    initrules(pr);
}

const allocdata=(pr:Project)=>
/*----------------------------------------------------------------
**  Input:   none
**  Output:  none
**  Returns: error code
**  Purpose: allocates memory for network data structures
**----------------------------------------------------------------
*/
{
    let n:number;
    let errcode =0;

    // Allocate node & link ID hash tables
    pr.network.NodeHashTable = hashtable_create();
    pr.network.LinkHashTable = hashtable_create();
    //ERRCODE(MEMCHECK(pr.network.NodeHashTable));
    //ERRCODE(MEMCHECK(pr.network.LinkHashTable));

    // Allocate memory for network nodes
    //*************************************************************
    // NOTE: Because network components of a given type are indexed
    // starting from 1, their arrays must be sized 1
    // element larger than the number of components.
    //*************************************************************
    if (!errcode)
    {
        n = pr.parser.MaxNodes + 1;
        pr.network.Node = Array.from({ length: n }, () => createDefaultSnode());
        pr.hydraul.NodeDemand = new Array(n).fill(0);
        pr.hydraul.NodeHead   = new Array(n).fill(0);
        pr.quality.NodeQual   = new Array(n).fill(0);
        // ERRCODE(MEMCHECK(pr.network.Node));
        // ERRCODE(MEMCHECK(pr.hydraul.NodeDemand));
        // ERRCODE(MEMCHECK(pr.hydraul.NodeHead));
        // ERRCODE(MEMCHECK(pr.quality.NodeQual));

    }



       
    

    // Allocate memory for network links
    if (!errcode)
    {
        n = pr.parser.MaxNodes + 1;
        pr.network.Link = Array.from({ length: n }, () => createDefaultSlink());
        pr.hydraul.LinkFlow = new Array(n).fill(0);
        pr.hydraul.LinkSetting   = new Array(n).fill(0);
        pr.hydraul.LinkStatus   = new Array(n).fill(0);
        // ERRCODE(MEMCHECK(pr.network.Node));
        // ERRCODE(MEMCHECK(pr.hydraul.NodeDemand));
        // ERRCODE(MEMCHECK(pr.hydraul.NodeHead));
        // ERRCODE(MEMCHECK(pr.quality.NodeQual));
        
    }

    // Allocate memory for tanks, sources, pumps, valves, and controls
    // (memory for Patterns and Curves arrays expanded as each is added)
    if (!errcode)
    {
        pr.network.Tank =Array.from({length:pr.parser.MaxTanks + 1},()=>createDefaultStank());
            
        pr.network.Pump =   Array.from({length:pr.parser.MaxPumps + 1},()=>createDefaultSpump());
            
        pr.network.Valve =   Array.from({length:pr.parser.MaxPumps + 1},()=>createDefaultSvalve());
            
            
        pr.network.Control =  Array.from({length:pr.parser.MaxPumps + 1},()=>createDefaultScontrol());
            
           
        //ERRCODE(MEMCHECK(pr.network.Tank));
        //ERRCODE(MEMCHECK(pr.network.Pump));
        //ERRCODE(MEMCHECK(pr.network.Valve));
        //ERRCODE(MEMCHECK(pr.network.Control));
    }

    // Initialize pointers used in nodes and links
    if (!errcode)
    {
        for (n = 0; n <= pr.parser.MaxNodes; n++)
        {
            pr.network.Node[n].D = null;    // node demand
            pr.network.Node[n].S = null;    // node source
            pr.network.Node[n].Comment = null;
        }
        for (n = 0; n <= pr.parser.MaxLinks; n++)
        {
            pr.network.Link[n].Vertices = null;
            pr.network.Link[n].Comment = null;
        }
    }

    // Allocate memory for rule base (see RULES.C)
    if (!errcode) errcode = allocrules(pr);
    return errcode;
}



const finddemand=(d:Pdemand , index:number)=>
/*----------------------------------------------------------------
**  Input:   d = pointer to start of a list of demands
**           index = the position of the demand to retrieve
**  Output:  none
**  Returns: the demand at the requested position
**  Purpose: finds the demand at a given position in a demand list
**----------------------------------------------------------------
*/
{
    let n:number = 1;
    if (index <= 0)return null;
    while (d)
    {
        if (n == index) break;
        n++;
        d = d.next;
    }
    return d;
}

const adddemand=(node:Snode ,dbase:number,dpat:number, dname:String)=>
/*----------------------------------------------------------------
**  Input:   node = a network junction node
**           dbase = base demand value
**           dpat = demand pattern index
**           dname = name of demand category
**  Output:  returns TRUE if successful, FALSE if not
**  Purpose: adds a new demand category to a node.
**----------------------------------------------------------------
*/
{
    let demand:Pdemand;
    let lastdemand:Pdemand;

    // Create a new demand struct
    demand=  {
          Base: dbase,
          Pat: dpat,
          Name : null,
          next:null,
    };


    // If node has no demands make this its first demand category
    if (node.D == null) node.D = demand;

    // Otherwise append this demand to the end of the node's demands list
    else
    {
        lastdemand = node.D;
        while (lastdemand.next) lastdemand = lastdemand.next;
        lastdemand.next = demand;
    }
    return true;
}

const freedemands=(node:Snode)=>
/*----------------------------------------------------------------
**  Input:   node = a network junction node
**  Output:  node
**  Purpose: frees the memory used for a node's list of demands.
**----------------------------------------------------------------
*/
{
    let nextdemand:Pdemand;
    let demand:Pdemand = node.D;
    while (demand != null)
    {
        nextdemand = demand.next;
        // free(demand.Name);
        // free(demand);
        demand = nextdemand;
    }
    node.D = null;
}
const addlinkvertex=(link:Slink, x:number,  y:number)=>
/*----------------------------------------------------------------
**  Input:   link = pointer to a network link
**           x = x-coordinate of a new vertex
**           y = y-coordiante of a new vertex
**  Returns: an error code
**  Purpose: adds to a link's collection of vertex points.
**----------------------------------------------------------------
*/
{
    let CHUNKSIZE:number = 5;
    let n:number;
    let vertices: Pvertices;
    if (link.Vertices == null)
    {
        const vertices= {
            Npts: 0,
            Capacity: CHUNKSIZE,
            X: Array(CHUNKSIZE).fill(0),
            Y: Array(CHUNKSIZE).fill(0)
        };

        link.Vertices = vertices;
    }
    vertices = link.Vertices;
    if (vertices.Npts >= vertices.Capacity)
    {
        vertices.Capacity += CHUNKSIZE;
        vertices.X.length = vertices.Capacity;
        vertices.Y.length = vertices.Capacity;

    for (let i = vertices.Npts; i < vertices.Capacity; i++) {
        vertices.X[i] = 0;
        vertices.Y[i] = 0;
    }
    
    n = vertices.Npts;
    vertices.X[n] = x;
    vertices.Y[n] = y;
    vertices.Npts++;
}
}

const freelinkvertices=(link:Slink)=>
/*----------------------------------------------------------------
**  Input:   vertices = list of link vertex points
**  Output:  none
**  Purpose: frees the memory used for a link's list of vertices.
**----------------------------------------------------------------
*/
{
    if (link.Vertices)
    {
        // free(link.Vertices.X);
        // free(link.Vertices.Y);
        // free(link.Vertices);
        link.Vertices = null;
    }
}

const buildadjlists=(net:Network)=>
/*
**--------------------------------------------------------------
** Input:   none
** Output:  returns error code
** Purpose: builds linked list of links adjacent to each node
**--------------------------------------------------------------
*/
{
    let i: number, j: number, k: number;
    let errcode = 0;
    let alink: Padjlist | null = null;

    // Create an array of adjacency lists
    freeadjlists(net);
    net.Adjlist = createAdjlistArray(net.Nnodes);
    
    for (i = 0; i <= net.Nnodes; i++) net.Adjlist[i] = null;

    // For each link, update adjacency lists of its end nodes
    for (k = 1; k <= net.Nlinks; k++)
    {
        i = net.Link[k].N1;
        j = net.Link[k].N2;

        // Include link in start node i's list
        let alink: Padjlist = {
            node: j,
            link: k,
            next: net.Adjlist[i]
        };
        net.Adjlist[i] = alink;

        // Include link in end node j's list
        alink = {
            node: i,
            link: k,
            next: net.Adjlist[j]
        };

        net.Adjlist[j] = alink;
    }
    if (errcode) freeadjlists(net);
    return errcode;
}


const freeadjlists=(net:Network)=>
/*
**--------------------------------------------------------------
** Input:   none
** Output:  none
** Purpose: frees memory used for nodal adjacency lists
**--------------------------------------------------------------
*/
{
    let i: number;
    let alink: Padjlist ;

    if (net.Adjlist == null) return;
    for (i = 0; i <= net.Nnodes; i++)
    {
        for (alink = net.Adjlist[i]; alink != null; alink = net.Adjlist[i])
        {
            net.Adjlist[i] = alink.next;
            //free(alink);
        }
    }
    //FREE(net.Adjlist);
}

const incontrols=(pr:Project, objType:number, index:number)=>
/*----------------------------------------------------------------
**  Input:   objType = type of object (either NODE or LINK)
**           index  = the object's index
**  Output:  none
**  Returns: 1 if any controls contain the object; 0 if not
**  Purpose: determines if any simple or rule-based controls
**           contain a particular node or link.
**----------------------------------------------------------------
*/
{
    const net:Network= pr.network;

    let i: number;
    let ruleObject: number;
    let premise: Spremise|null ;
    let action: Saction|null;

    // Check simple controls
    for (i = 1; i <= net.Ncontrols; i++)
    {
        if (objType == ObjectType.NODE && net.Control[i].Node == index) return 1;
        if (objType == ObjectType.LINK && net.Control[i].Link == index) return 1;
    }

    // Check rule-based controls
    for (i = 1; i <= net.Nrules; i++)
    {
        // Convert objType to a rule object type
        if (objType == ObjectType.NODE) ruleObject = 6;
        else                 ruleObject = 7;

        // Check rule's premises
        premise = net.Rule[i].Premises;
        while (premise != null)
        {
            if (ruleObject == premise.object && premise.index == index) return 1;
            premise = premise.next;
        }

        // Rule actions only need to be checked for link objects
        if (objType == ObjectType.LINK)
        {
            // Check rule's THEN actions
            action = net.Rule[i].ThenActions;
            while (action != null)
            {
                if (action.link == index) return 1;
                action = action.next;
            }

            // Check rule's ELSE actions
            action = net.Rule[i].ElseActions;
            while (action != null)
            {
                if (action.link == index) return 1;
                action = action.next;
            }
        }
    }
    return 0;
}

const valvecheck=(pr:Project, index:number, type:number, j1:number, j2:number)=>
/*
**--------------------------------------------------------------
**  Input:   index = link index
**           type = valve type
**           j1   = index of upstream node
**           j2   = index of downstream node
**  Output:  returns an error code
**  Purpose: checks for illegal connections between valves
**--------------------------------------------------------------
*/
{
    const net:Network= pr.network;

    let k: number;
    let vj1: number;
    let vj2: number;
    let vtype: LinkType;
    let link: Slink | null = null;
    let valve: Svalve | null = null;


    if (type == LinkType.PRV || type == LinkType.PSV || type == LinkType.FCV)
    {
        // Can't be connected to a fixed grade node
        if (j1 > net.Njuncs || j2 > net.Njuncs) return 219;

        // Examine each existing valve
        for (k = 1; k <= net.Nvalves; k++)
        {
            valve = net.Valve[k];
            if (valve.Link == index) continue;
            link = net.Link[valve.Link];
            vj1 = link.N1;
            vj2 = link.N2;
            vtype = link.Type;

            // Cannot have two PRVs sharing downstream nodes or in series
            if (vtype == LinkType.PRV && type == LinkType.PRV)
            {
                if (vj2 == j2 || vj2 == j1 || vj1 == j2) return 220;
            }

            // Cannot have two PSVs sharing upstream nodes or in series
            if (vtype == LinkType.PSV && type == LinkType.PSV)
            {
                if (vj1 == j1 || vj1 == j2 || vj2 == j1) return 220;
            }

            // Cannot have LinkType.PSV connected to downstream node of PRV
            if (vtype == LinkType.PSV && type == LinkType.PRV && vj1 == j2) return 220;
            if (vtype == LinkType.PRV && type == LinkType.PSV && vj2 == j1) return 220;

            // Cannot have LinkType.PSV connected to downstream node of FCV
            // nor have LinkType.PRV connected to upstream node of FCV
            if (vtype == LinkType.FCV && type == LinkType.PSV && vj2 == j1) return 220;
            if (vtype == LinkType.FCV && type == LinkType.PRV && vj1 == j2) return 220;
            if (vtype == LinkType.PSV && type == LinkType.FCV && vj1 == j2) return 220;
            if (vtype == LinkType.PRV && type == LinkType.FCV && vj2 == j1) return 220;
        }
    }
    return 0;
}

export const findnode=(network:Network, id:string)=>
/*----------------------------------------------------------------
**  Input:   id = node ID
**  Output:  none
**  Returns: index of node with given ID, or 0 if ID not found
**  Purpose: uses hash table to find index of node with given ID
**----------------------------------------------------------------
*/
{
    return (hashtable_find(network.NodeHashTable, id));
}

export const findlink=(network:Network, id:string)=>
/*----------------------------------------------------------------
**  Input:   id = link ID
**  Output:  none
**  Returns: index of link with given ID, or 0 if ID not found
**  Purpose: uses hash table to find index of link with given ID
**----------------------------------------------------------------
*/
{
    return (hashtable_find(network.LinkHashTable, id));
}

const findtank=(network:Network, index:number)=>
/*----------------------------------------------------------------
**  Input:   index = node index
**  Output:  none
**  Returns: index of tank with given node id, or NOTFOUND if tank not found
**  Purpose: for use in the deletenode function
**----------------------------------------------------------------
*/
{
    
    let a=network.Tank.find((el)=>el.Node==index)
    if(a){
        let i = network.Tank.indexOf(a)
        if(i!=-1){
            return i;
        }
    }
    return NOTFOUND;
}

export const findpump=(network:Network, index:number)=>
/*----------------------------------------------------------------
**  Input:   index = link ID
**  Output:  none
**  Returns: index of pump with given link id, or NOTFOUND if pump not found
**  Purpose: for use in the deletelink function
**----------------------------------------------------------------
*/
{
   let a=network.Pump.find((el)=>el.Link==index)
    if(a){
        let i = network.Pump.indexOf(a)
        if(i!=-1){
            return i;
        }
    }
    return NOTFOUND;
}

const findvalve=(network:Network, index:number)=>
/*----------------------------------------------------------------
**  Input:   index = link ID
**  Output:  none
**  Returns: index of valve with given link id, or NOTFOUND if valve not found
**  Purpose: for use in the deletelink function
**----------------------------------------------------------------
*/
{
    let a=network.Valve.find((el)=>el.Link==index)
    if(a){
        let i = network.Valve.indexOf(a)
        if(i!=-1){
            return i;
        }
    }
    return NOTFOUND;
}

export const findpattern=(network:Network,id:string)=>
/*----------------------------------------------------------------
**  Input:   id = time pattern ID
**  Output:  none
**  Returns: time pattern index, or -1 if pattern not found
**  Purpose: finds index of time pattern given its ID
**----------------------------------------------------------------
*/
{   let a=network.Pattern.find((el)=>el.ID==id)
    if(a){
        let i = network.Pattern.indexOf(a)
        if(i!=-1){
            return i;
        }
    }
    return -1;
    
}

export const findcurve=(network:Network, id:string)=>
/*----------------------------------------------------------------
**  Input:   id = data curve ID
**  Output:  none
**  Returns: data curve index, or 0 if curve not found
**  Purpose: finds index of data curve given its ID
**----------------------------------------------------------------
*/
{
    let a=network.Curve.find((el)=>el.ID==id)
    if(a){
        let i = network.Curve.indexOf(a)
        if(i!=-1){
            return i;
        }
    }
    return -1;
}

const adjustpattern=(pat:number,  index:number)=>
/*----------------------------------------------------------------
** Local function that modifies a reference to a deleted time pattern
**----------------------------------------------------------------
*/
{
	if (pat == index) return 0;
	else if (pat > index) return(pat)--;
}

const adjustpatterns=(network:Network, index:number)=>
/*----------------------------------------------------------------
**  Input:   index = index of time pattern being deleted
**  Output:  none
**  Purpose: modifies references made to a deleted time pattern
**----------------------------------------------------------------
*/
{   let j:number;
    let demand: Pdemand = null;
    let source: Psource = null;

    // Adjust patterns used by junctions
    for (j = 1; j <= network.Nnodes; j++)
    {
        // Adjust demand patterns
        for (demand = network.Node[j].D; demand != null; demand = demand.next)
        {
            adjustpattern(demand.Pat, index);
        }
        // Adjust WQ source patterns
        source = network.Node[j].S;
        if (source) adjustpattern(source.Pat, index);
    }

    // Adjust patterns used by reservoir tanks
    for (j = 1; j <= network.Ntanks; j++)
    {
        adjustpattern(network.Tank[j].Pat, index);
    }

    // Adjust patterns used by pumps
    for (j = 1; j <= network.Npumps; j++)
    {
        adjustpattern(network.Pump[j].Upat, index);
        adjustpattern(network.Pump[j].Epat, index);
    }
}

const adjustcurve=(curve:number, index:number)=>
/*----------------------------------------------------------------
** Local function that modifies a reference to a deleted data curve
**----------------------------------------------------------------
*/
{
    if (curve == index) return 0;
    else if (curve > index) return (curve)--;
}

const adjustcurves=(network:Network,  index:number)=>
/*----------------------------------------------------------------
**  Input:   index = index of data curve being deleted
**  Output:  none
**  Purpose: modifies references made to a deleted data curve
**----------------------------------------------------------------
*/
{
    let j: number;
    let k: number;
    let setting: number;


    // Adjust tank volume curves
    for (j = 1; j <= network.Ntanks; j++)
    {
        adjustcurve(network.Tank[j].Vcurve, index);
    }

    // Adjust pump curves
    for (j = 1; j <= network.Npumps; j++)
    {
        adjustcurve(network.Pump[j].Hcurve, index);
        adjustcurve(network.Pump[j].Ecurve, index);
    }

    // Adjust GPV curves
    for (j = 1; j <= network.Nvalves; j++)
    {
        k = network.Valve[j].Link;
        if (network.Link[k].Type == LinkType.GPV)
        {
            setting = Math.ceil(network.Link[k].Kc);
            adjustcurve(setting, index);
            network.Link[k].Kc = setting;
        }
    }
}

const adjustpumpparams=(pr:Project, curveIndex:number)=>
/*----------------------------------------------------------------
**  Input:   curveIndex = index of a data curve
**  Output:  returns an error code
**  Purpose: updates head curve parameters for pumps using a 
**           curve whose data have been modified.
**----------------------------------------------------------------
*/
{
    let network:Network = pr.network;

    let Ucf = pr.Ucf;
    let j:number;
    let err:number = 0;
    let pump:Spump;
    
    // Check each pump
    for (j = 1; j <= network.Npumps; j++)
    {
        // Pump uses curve as head curve
        pump = network.Pump[j];
        if ( curveIndex == pump.Hcurve)
        {
            // Update its head curve parameters
            pump.Ptype = PumpType.NOCURVE;
            err = updatepumpparams(pr, curveIndex);
            if (err > 0) break;
            
            // Convert parameters to internal units
            if (pump.Ptype == PumpType.POWER_FUNC)
            {
                pump.H0 /= Ucf[FieldType.HEAD];
                pump.R *= (Math.pow(Ucf[FieldType.FLOW], pump.N) / Ucf[FieldType.HEAD]);
            }
            pump.Q0 /= Ucf[FieldType.FLOW];
            pump.Qmax /= Ucf[FieldType.FLOW];
            pump.Hmax /= Ucf[FieldType.HEAD];
        }
    }
    return err;
}
        

const resizecurve=(curve:Scurve, size:number)=>
/*----------------------------------------------------------------
**  Input:   curve = a data curve object
**           size = desired number of curve data points
**  Output:  error code
**  Purpose: resizes a data curve to a desired size
**----------------------------------------------------------------
*/
{
    let x:number[];
    let y:number[];

    if (curve.Capacity < size)
    {
        for (let i = curve.Capacity; i < size; i++) {
            curve.X[i] = 0;
            curve.Y[i] = 0;
        }
       
        curve.Capacity = size;
    }
    return 0;
}

const getcomment=(network:Network, object:number, index:number, char *comment)=>
//----------------------------------------------------------------
//  Input:   object = a type of network object
//           index = index of the specified object
//           comment = the object's comment string
//  Output:  error code
//  Purpose: gets the comment string assigned to an object.
//----------------------------------------------------------------
{   //we will change it later because of comment passed by reference
    let currentcomment:string;

    // Get pointer to specified object's comment
    switch (object)
    {
    case ObjectType.NODE:
        if (index < 1 || index > network.Nnodes) return 251;
        currentcomment = network.Node[index].Comment;
        break;
    case ObjectType.LINK:
        if (index < 1 || index > network.Nlinks) return 251;
        currentcomment = network.Link[index].Comment;
        break;
    case ObjectType.TIMEPAT:
        if (index < 1 || index > network.Npats) return 251;
        currentcomment = network.Pattern[index].Comment;
        break;
    case ObjectType.CURVE:
        if (index < 1 || index > network.Ncurves) return 251;
        currentcomment = network.Curve[index].Comment;
        break;
    default:
        comment= "";
        return 251;
    }

    // Copy the object's comment to the returned string
    if (currentcomment) comment=currentcomment;
    else comment[0] = '\0';
    return 0;
}

const setcomment=(network:Network, object:number, index:number, const char *newcomment)=>
//----------------------------------------------------------------
//  Input:   object = a type of network object
//           index = index of the specified object
//           newcomment = new comment string
//  Output:  error code
//  Purpose: sets the comment string of an object.
//----------------------------------------------------------------
{
    let comment:string;

    switch (object)
    {
    case ObjectType.NODE:
        if (index < 1 || index > network.Nnodes) return 251;
        comment = network.Node[index].Comment;
        network.Node[index].Comment = comment newcomment;
        return 0;

    case ObjectType.LINK:
        if (index < 1 || index > network.Nlinks) return 251;
        comment = network.Link[index].Comment;
        network.Link[index].Comment = xstrcpy(comment, newcomment, MAXMSG);
        return 0;

    case ObjectType.TIMEPAT:
        if (index < 1 || index > network.Npats) return 251;
        comment = network.Pattern[index].Comment;
        network.Pattern[index].Comment = xstrcpy(comment, newcomment, MAXMSG);
        return 0;

    case ObjectType.CURVE:
        if (index < 1 || index > network.Ncurves) return 251;
        comment = network.Curve[index].Comment;
        network.Curve[index].Comment = xstrcpy(comment, newcomment, MAXMSG);
        return 0;

    default: return 251;
    }
}

const namevalid=(const char *name)=>
//----------------------------------------------------------------
//  Input:   name = name used to ID an object
//  Output:  returns TRUE if name is valid, FALSE if not
//  Purpose: checks that an object's ID name is valid.
//----------------------------------------------------------------
{
    size_t n = strlen(name);
    if (n < 1 || n > MAXID || strpbrk(name, " ;") || name[0] == '"') return FALSE;
    return TRUE;
}

const getTmpName (char *fname)
//----------------------------------------------------------------
//  Input:   fname = file name string
//  Output:  an unused file name
//  Purpose: creates a temporary file name with an "en" prefix
//           or a blank name if an error occurs.
//----------------------------------------------------------------
{
#ifdef _WIN32

    char* name = NULL;

    // --- use Windows _tempnam function to get a pointer to an
    //     unused file name that begins with "en"
    strcpy(fname, "");
    name = _tempnam(NULL, "en");
    if (name)
    {
        // --- copy the file name to fname
        if (strlen(name) < MAXFNAME) strncpy(fname, name, MAXFNAME);

        // --- free the pointer returned by _tempnam
        free(name);
    }
    // --- for non-Windows systems:
#else
    // --- use system function mkstemp() to create a temporary file name
/*    
    int f = -1;
    strcpy(fname, "enXXXXXX");
    f = mkstemp(fname);
    close(f);
    remove(fname);
*/
    strcpy(fname, "enXXXXXX");
    FILE *f = fdopen(mkstemp(fname), "r");
    if (f == NULL) strcpy(fname, "");
    else fclose(f);
    remove(fname);
#endif
}

char *xstrcpy(char **s1, const char *s2, const size_t n)
//----------------------------------------------------------------
//  Input:   s1 = destination string
//           s2 = source string
//           n = maximum size of strings
//  Output:  none
//  Purpose: like strcpy except for dynamic strings.
//  Note:    The calling program is responsible for ensuring that
//           s1 points to a valid memory location or is NULL. E.g.,
//           the following code will likely cause a segment fault:
//             char *s;
//             s = xstrcpy(s, "Some text");
//           while this would work correctly:
//             char *s = NULL;
//             s = xstrcpy(s, "Some text");
//----------------------------------------------------------------
{
    size_t n1 = 0, n2 = 0;

    // Find size of source string
    if (s2) n2 = strlen(s2);
    if (n2 > n) n2 = n;

    // Source string is empty -- free destination string
    if (n2 == 0)
    {
        free(*s1);
        *s1 = NULL;
        return NULL;
    }

    // See if size of destination string needs to grow
    if (*s1) n1 = strlen(*s1);
    if (n2 > n1) *s1 = realloc(*s1, (n2 + 1) * sizeof(char));

    // Copy the source string into the destination string
    strncpy(*s1, s2, n2+1);
    return *s1;
}

int strcomp(const char *s1, const char *s2)
/*---------------------------------------------------------------
**  Input:   s1 = character string
**           s2 = character string
**  Output:  none
**  Returns: 1 if s1 is same as s2, 0 otherwise
**  Purpose: case insensitive comparison of strings s1 & s2
**---------------------------------------------------------------
*/
{
    int i;
    for (i = 0; UCHAR(s1[i]) == UCHAR(s2[i]); i++)
    {
        if (!s1[i + 1] && !s2[i + 1]) return 1;
    }
    return 0;
}

export const interp(int n, double x[], double y[], double xx)
/*----------------------------------------------------------------
**  Input:   n  = number of data pairs defining a curve
**           x  = x-data values of curve
**           y  = y-data values of curve
**           xx = specified x-value
**  Output:  none
**  Returns: y-value on curve at x = xx
**  Purpose: uses linear interpolation to find y-value on a
**           data curve corresponding to specified x-value.
**  NOTE:    does not extrapolate beyond endpoints of curve.
**----------------------------------------------------------------
*/
{
    int k, m;
    double dx, dy;

    m = n - 1;                        // Highest data index
    if (xx <= x[0]) return (y[0]);    // xx off low end of curve
    for (k = 1; k <= m; k++)          // Bracket xx on curve
    {
        if (x[k] >= xx)               // Interp. over interval
        {
            dx = x[k] - x[k - 1];
            dy = y[k] - y[k - 1];
            if (ABS(dx) < TINY) return (y[k]);
            else return (y[k] - (x[k] - xx) * dy / dx);
        }
    }
    return (y[m]); // xx off high end of curve
}

char *geterrmsg(int errcode, char *msg)
/*----------------------------------------------------------------
**  Input:   errcode = error code
**  Output:  none
**  Returns: pointer to string with error message
**  Purpose: retrieves text of error message
**----------------------------------------------------------------
*/
{
    switch (errcode)
    {

//#define DAT(code,string) case code: sprintf(msg, "%s", string); break;
#define DAT(code,string) case code: strcpy(msg, string); break;
#include "errors.dat"
#undef DAT

    default:
        strcpy(msg, "");
    }
    return (msg);
}

void errmsg(Project *pr, int errcode)
/*----------------------------------------------------------------
**  Input:   errcode = error code
**  Output:  none
**  Purpose: writes error message to report file
**----------------------------------------------------------------
*/
{
    char errmsg[MAXMSG + 1] = "";
    if (errcode == 309) /* Report file write error -  */
    {                   /* Do not write msg to file.  */

    }
    else if (pr.report.RptFile != NULL && pr.report.Messageflag && errcode > 100)
    {
        sprintf(pr.Msg, "Error %d: %s", errcode, geterrmsg(errcode, errmsg));
        writeline(pr, pr.Msg);
    }
}

void writewin(void(*vp)(char *), char *s)
/*----------------------------------------------------------------
**  Input:   text string
**  Output:  none
**  Purpose: passes character string to viewprog() in
**           application which calls the EPANET DLL
**----------------------------------------------------------------
*/
{
    char progmsg[MAXMSG + 1];
    if (vp != NULL)
    {
        strncpy(progmsg, s, MAXMSG);
        vp(progmsg);
    }
}
