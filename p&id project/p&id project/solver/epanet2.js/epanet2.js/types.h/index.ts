/*
-------------------------------------------
   Definition of 4-byte integers & reals
-------------------------------------------
*/
import { HashTable} from '../hash';
  

/*
----------------------------------------------
   Various constants
----------------------------------------------
*/
export const   CODEVERSION    =    20200
export const   MAGICNUMBER     =   516114521
export const   ENGINE_VERSION  =   201   // Used for binary hydraulics file
export const   EOFMARK         =   0x1A  // Use 0x04 for UNIX systems
export const   MAXTITLE = 3        // Max. # title lines
export const   TITLELEN = 79       // Max. # characters in a title line
export const   MAXID    = 31       // Max. # characters in ID name
export const   MAXMSG   = 255      // Max. # characters in message text
export const   MAXLINE  = 1024     // Max. # characters read from input line
export const   MAXFNAME = 259      // Max. # characters in file name
export const   MAXTOKS  = 40       // Max. items per line of input
export const   TRUE     = 1
export const   FALSE    = 0
export const   FULL     = 2
export const   BIG      = 1.E10
export const   TINY     = 1.E-6
export const   MISSING  = -1.E10     // Missing value indicator
export const   DIFFUS   = 1.3E-8     // Diffusivity of chlorine
                               // @ 20 deg C (sq ft/sec)
export const   VISCOS  =  1.1E-5     // Kinematic viscosity of water
                               // @ 20 deg C (sq ft/sec)
export const   MINPDIFF =  0.1        // PDA min. pressure difference (psi or m)
export const   SEPSTR  =  " \t\n\r"  // Token separator characters

  export const   PI    =    3.141592654


/*
----------------------------------------------
   Flow units conversion factors
----------------------------------------------
*/
export const   GPMperCFS  = 448.831
export const   AFDperCFS  = 1.9837
export const   MGDperCFS  = 0.64632
export const   IMGDperCFS = 0.5382
export const   LPSperCFS  = 28.317
export const   LPMperCFS  = 1699.0
export const   CMHperCFS  = 101.94
export const   CMDperCFS =  2446.6
export const   MLDperCFS =  2.4466
export const   M3perFT3  =  0.028317
export const   LperFT3   =  28.317
export const   MperFT    =  0.3048
export const   PSIperFT =  0.4333
export const   KPAperPSI =  6.895
export const   KWperHP   =  0.7457
export const   SECperDAY =  86400


/*
---------------------------------------------------------------------
   Conversion macros to be used in place of functions
---------------------------------------------------------------------
*/
export const INT =(x):number => Math.ceil(x);                   // integer portion of x
export const FRAC=(x):number =>  { return x-INT(x) };               // fractional part of x
export const ABS=(x) :number=>  Math.abs (x)       // absolute value of x
export const MIN=(x,y):number=> Math.min(x,y);     // minimum of x and y
export const MAX=(x,y):number=> Math.max(x,y);     // maximum of x and y
export const ROUND=(x):number => Math.round(x);
                                              // round-off of x
export const MOD=(x,y):number=> x%y ;                    // x modulus y
export const SQR=(x):number=>   x*x;                    // x-squared
export const SGN=(x):1|-1 =>  ((x)<0) ? (-1) : (1);       // sign of x
export const UCHAR=(x):string =>String(x).toUpperCase() // uppercase char of x
/*
------------------------------------------------------
   Macro to evaluate function x with error checking
   (Fatal errors are numbered higher than 100)
------------------------------------------------------
*/

const ERRCODEInitializer=()=>{
    let errcode=0
    return(
        (x:number)=>{
            if(errcode>100){
                return errcode
            }else{
                if(x>errcode){
                    errcode=x;
                    return x;
                }
            }
        }
    )
}

export const ERRCODE= ERRCODEInitializer();


/*
----------------------------------------------
   Enumerated Data Types
----------------------------------------------
*/

export enum ObjectType {
   NODE,
  LINK,
  TIMEPAT,
  CURVE,
  CONTROL,
  RULE
}

export enum NodeType {
 JUNCTION,
  RESERVOIR,
  TANK
}

export enum LinkType {
 CVPIPE,        // pipe with check valve
  PIPE,          // pipe
  PUMP,          // pump
  PRV,           // pressure reducing valve
  PSV,           // pressure sustaining valve
  PBV,           // pressure breaker valve
  FCV,           // flow control valve
  TCV,           // throttle control valve
  GPV            // general purpose valve
}

export enum HydFiletype {
  USE,           // use hydraulics file from previous run
  SAVE,          // save hydraulics file after current run
  SCRATCH        // use temporary hydraulics file
}

export enum QualType {
  NONE,          // no quality analysis
  CHEM,          // analyze a chemical
  AGE,           // analyze water age
  TRACE          // trace % of flow from a source
}

export enum CurveType {
  VOLUME_CURVE,  // volume curve
  PUMP_CURVE,    // pump curve
  EFFIC_CURVE,   // efficiency curve
  HLOSS_CURVE,   // head loss curve
  GENERIC_CURVE  // generic curve
}
export enum PumpType {
  CONST_HP,      // constant horsepower
  POWER_FUNC,    // power function
  CUSTOM,        // user-defined custom curve
  NOCURVE
}

export enum SourceType {
 CONCEN,        // inflow concentration
  MASS,          // mass inflow booster
  SETPOINT,      // setpoint booster
  FLOWPACED      // flow paced booster
}
export enum ControlType {
  LOWLEVEL,      // act when grade below set level
  HILEVEL,       // act when grade above set level
  TIMER,         // act when set time reached
  TIMEOFDAY      // act when time of day occurs
}

export enum StatusType {
  XHEAD,         // pump cannot deliver head (closed)
  TEMPCLOSED,    // temporarily closed
  CLOSED,        // closed
  OPEN,          // open
  ACTIVE,        // valve active (partially open)
  XFLOW,         // pump exceeds maximum flow
  XFCV,          // FCV cannot supply flow
  XPRESSURE,     // valve cannot supply pressure
  FILLING,       // tank filling
  EMPTYING,      // tank emptying
  OVERFLOWING    // tank overflowing
}

export enum HeadLossType {
 HW,            // Hazen-Williams
  DW,            // Darcy-Weisbach
  CM             // Chezy-Manning
}

export enum UnitsType {
 US,            // US
  SI             // SI (metric)
}

export enum FlowUnitsType {
  CFS,           // cubic feet per second
  GPM,           // gallons per minute
  MGD,           // million gallons per day
  IMGD,          // imperial million gal. per day
  AFD,           // acre-feet per day
  LPS,           // liters per second
  LPM,           // liters per minute
  MLD,           // megaliters per day
  CMH,           // cubic meters per hour
  CMD            // cubic meters per day
}

export enum PressureUnitsType {
   PSI,           // pounds per square inch
  KPA,           // kiloPascals
  METERS         // meters
}

export enum RangeType {
  LOW,           // lower limit
  HI,            // upper limit
  PREC           // precision
}

export enum MixType {
  MIX1,          // complete mix model
  MIX2,          // 2-compartment model
  FIFO,          // first in, first out modelST
  LIFO           // last in, first out model
}

export enum StatisticType {
  SERIES,        // point time series
  AVG,           // time-averages
  MIN,           // minimum values
  MAX,           // maximum values
  RANGE          // max - min values
}

export enum FieldType {
  ELEV = 0,      // nodal elevation
  DEMAND,        // nodal demand flow
  HEAD,          // nodal hydraulic head
  PRESSURE,      // nodal pressure
  QUALITY,       // nodal water quality

  LENGTH,        // link length
  DIAM,          // link diameter
  FLOW,          // link flow rate
  VELOCITY,      // link flow velocity
  HEADLOSS,      // link head loss
  LINKQUAL,      // avg. water quality in link
  STATUS,        // link status
  SETTING,       // pump/valve setting
  REACTRATE,     // avg. reaction rate in link
  FRICTION,      // link friction factor

  POWER,         // pump power output
  TIME,          // simulation time
  VOLUME,        // tank volume
  CLOCKTIME,     // simulation time of day
  FILLTIME,      // time to fill a tank
  DRAINTIME,     // time to drain a tank
  MAXVAR         // total number of variable fields
}

export enum SectionType {
  _TITLE, _JUNCTIONS, _RESERVOIRS, _TANKS, _PIPES, _PUMPS,
  _VALVES, _CONTROLS, _RULES, _DEMANDS, _SOURCES, _EMITTERS,
  _PATTERNS, _CURVES, _QUALITY, _STATUS, _ROUGHNESS, _ENERGY,
  _REACTIONS, _MIXING, _REPORT, _TIMES, _OPTIONS,
    _COORDS, _VERTICES, _LABELS, _BACKDROP, _TAGS, _END
}

export enum HdrType {
   STATHDR,       // hydraulic status header
  ENERHDR,       // energy usage header
  NODEHDR,       // node results header
  LINKHDR        // link results header
}

export enum FlowDirection {
  NEGATIVE = -1,  // flow in reverse of pre-assigned direction
  ZERO_FLOW = 0,  // zero flow
  POSITIVE = 1    // flow in pre-assigned direction
}

export enum DemandModelType {
  DDA,           // demand driven analysis
  PDA            // pressure driven analysis
}
/*
------------------------------------------------------
   Fundamental Data Structures
------------------------------------------------------
*/

export type IDstring            // Holds component ID label
= {
   ID:string;
};
 // Time Pattern Object
export type Spattern = {
  ID: string;         // pattern ID
  Comment: string;    // pattern comment
  Length: number;     // pattern length
  F: number[];        // pattern factors
};

export type Scurve = {
  ID: string;          // curve ID
  Comment: string;     // curve comment
  Type: CurveType;     // curve type (assumes CurveType is another exported type or enum)
  Npts: number;        // number of points
  Capacity: number;    // size of X & Y arrays
  X: number[];         // x-values
  Y: number[];         // y-values
};

export type Sdemand = {   // Demand List Item
  Base: number;           // baseline demand
  Pat: number;            // pattern index
  Name: string|null           // demand category name
  next: Sdemand | null;   // next demand list item
};

// For a "pointer to the demand list" (Pdemand), just use Sdemand | null
export type Pdemand = Sdemand | null;
export type Senergy = {
  TimeOnLine: number; // hours pump is online
  Efficiency: number;// total time wtd. efficiency
  KwHrsPerFlow: number;// total kw-hrs per unit of flow
  KwHrs: number;// total kw-hrs consumed
  MaxKwatts: number;// max. kw consumed
  TotalCost: number;// total pumping cost
};

export type Ssource = {   // Water Quality Source Object
  C0: number;  // base concentration/mass
  Pat: number;// pattern index
  Smass: number; // actual mass flow rate
  Type: SourceType;  // type of source
};
export type Psource = Ssource ;

// Coordinates of a link's vertices
export type Svertices = {
  X: number[]; // array of x-coordinates
  Y: number[]; // array of y-coordinates
  Npts: number;// number of vertex points
  Capacity: number;// capacity of coordinate arrays
};
export type Pvertices = Svertices | null;

export type Snode = { // Node Object
  ID: string;  // node ID
  X: number;  // x-coordinate
  Y: number;  // y-coordinate
  El: number;// elevation
  D: Pdemand;// demand pointer
  S: Psource ; // source pointer
  C0: number;  // initial quality
  Ke: number;// emitter coeff.
  Rpt: number;// reporting flag
  ResultIndex: number;// saved result index
  Type: NodeType;// node type
  Comment: string;// node comment
};

// Link Object
export type Slink = {
  ID: string;// link ID
  N1: number;// start node index
  N2: number; // end node index
  Diam: number; // diameter
  Len: number;// length
  Kc: number;// roughness
  Km: number;  // minor loss coeff.
  Kb: number; // bulk react. coeff.
  Kw: number;// wall react. coef.
  R: number; // flow resistance
  Rc: number; // reaction coeff.
  Type: LinkType;// link type
  Status: StatusType;// initial status
  Vertices: Pvertices | null;// internal vertex coordinates
  Rpt: number; // reporting flag
  ResultIndex: number;// saved result index
  Comment: string;// link comment
};              

export type Stank = {// Tank Object
  Node: number;// node index of tank
  A: number;// tank area
  Hmin: number;// minimum water elev
  Hmax: number; // maximum water elev
  H0: number;// initial water elev
  Vmin: number; // minimum volume
  Vmax: number;// maximum volume
  V0: number;// initial volume
  Kb: number;// bulk reaction coeff.
  V: number;// tank volume
  C: number;// concentration
  Pat: number;// fixed grade time pattern
  Vcurve: number;// volume v. elev. curve index
  MixModel: MixType;// type of mixing model
  V1max: number;// mixing compartment size
  CanOverflow: number;// tank can overflow or not
};


export type Spump = {
  Link: number;
  Ptype: number;
  Q0: number;
  Qmax: number;
  Hmax: number;
  H0: number;
  R: number;
  N: number;
  Hcurve: number;
  Ecurve: number;
  Upat: number;
  Epat: number;
  Ecost: number;
  Energy: Senergy;
};

// Valve Object
export type Svalve = {
  Link: number;
};

export type Scontrol = {// Control Statement
  Link: number;// link index
  Node: number;// control node index
  Time: number; // control time
  Grade: number; // control grade
  Setting: number;// new link setting
  Status: StatusType;// new link status
  Type: ControlType; // control type
};

export type SField = { // Field Object of Report Table
  Name: string;// name of reported variable
  Units: string;// units of reported variable
  Enabled: number;// enabled if in table
  Precision: number; // number of decimal places
  RptLim: [number, number];  // lower/upper report limits
};
export type Sadjlist = {// Node Adjacency List Item
  node: number;// index of connecting node
  link: number; // index of connecting link
  next: Sadjlist | null;// next item in list
};
export type Padjlist = Sadjlist | null;


export type Sseg = {
  v: number;
  c: number;
  prev: Pseg | null;
};
export type Pseg = Sseg | null;
export type Spremise = {
  logop: number;             // logical operator (IF, AND, OR)
  object: number;            // NODE or LINK
  index: number;             // object's index
  variable: number;          // pressure, flow, etc.
  relop: number;             // relational operator (=, >, <, etc.)
  status: number;            // variable's status (OPEN, CLOSED)
  value: number;             // variable's value
  next: Spremise | null;     // next premise clause
};

export type Saction = {  // Rule Action Clause
  link: number;  // link index
  status: number; // link's status
  setting: number;// link's setting
  next: Saction | null;
};

// Control Rule Structure
export type Srule = {
  label: string;// rule label
  priority: number; // priority level
  Premises: Spremise | null;// list of premises
  ThenActions: Saction | null;     // list of THEN actions
  ElseActions: Saction | null;// list of ELSE actions
};
export type SactionList = {// Action List Item
  ruleIndex: number;// index of rule action belongs to
  action: Saction | null;// an action clause
  next: SactionList | null;// next action on the list
};
export type SmassBalance = {
  initial: number;
  inflow: number;
  outflow: number;
  reacted: number;
  final: number;
  ratio: number;
};

/*
------------------------------------------------------
  Wrapper Data Structures
------------------------------------------------------
*/

// Input File Parser Wrapper
// Input File Parser Wrapper
export type Parser = {
  InFile?: unknown; // FILE* is not directly representable in TS,Input file handle

  DefPatID: string;// Default demand pattern ID
  InpFname: string;// Input file name
  Tok: string[];
  Comment: string;
  LineComment: string;

  MaxNodes: number;
  MaxLinks: number;
  MaxJuncs: number;
  MaxPipes: number;
  MaxTanks: number;
  MaxPumps: number;
  MaxValves: number;
  MaxControls: number;
  MaxRules: number;
  MaxPats: number;
  MaxCurves: number;
  Ntokens: number;
  Ntitle: number;
  ErrTok: number;
  Unitsflag: number;
  Flowflag: number;
  Pressflag: number;
  DefPat: number;

  PrevPat: Spattern | null;
  PrevCurve: Scurve | null;
  X: number[];
};
// Time Step Wrapper
export type Times = {
  Tstart: number; // Starting time of day
  Hstep: number;// Nominal hyd. time step
  Pstep: number;// Time pattern time step
  Pstart: number;// Starting pattern time
  Rstep: number; // Reporting time step
  Rstart: number;// Time when reporting starts
  Rtime: number;// Next reporting time
  Htime: number;// Current hyd. time
  Hydstep: number;// Actual hydraulic time step
  Qstep: number;// Quality time step
  Qtime: number;// Current quality time
  Rulestep: number;// Rule evaluation time step
  Dur: number; // Duration of simulation

};

export type Report = {
  RptFile?: string;// Report file handle

  Nperiods: number;// Number of reporting periods
  PageSize: number;// Lines/page in output report/
  Rptflag: number; // Report flag
  Tstatflag: number;// Report time series statistic flag
  Summaryflag: number;// Report summary flag
  Messageflag: number;// Error/warning message flag
  Statflag: number;// Status report flag
  Energyflag: number;// Energy report flag
  Nodeflag: number; // Node report flag
  Linkflag: number;// Link report flag
  Fprinterr: number;// File write error flag

  LineNum: number;// Current line number
  PageNum: number;

  Atime: string;
  Rpt1Fname: string;
  Rpt2Fname: string;
  DateStamp: string;

  Field: SField[];
};

// Output File Wrapper
export type Outfile = {
  HydFname: string;// Hydraulics file name
  OutFname: string;// Binary output file name

  Outflag: number;// Output file flag
  Hydflag: number; // Hydraulics flag
  SaveHflag: number;// Hydraulic results saved flag
  SaveQflag: number;// Quality results saved flag
  Saveflag: number;// General purpose save flag

  HydOffset: number;// Hydraulics file byte offset
  OutOffset1: number; // 1st output file byte offset
  OutOffset2: number; // 2nd output file byte offset

  OutFile?: unknown; // Output file handle
  HydFile?: unknown;// Hydraulics file handle
  TmpOutFile?: unknown;// Temporary file handle

};
// Rule-Based Controls Wrapper
export type Rules = {
  ActionList: SactionList | null;
  RuleState: number;
  Errcode: number;
  Time1: number;
  LastPremise: Spremise | null;
  LastThenAction: Saction | null;
  LastElseAction: Saction | null;
};

// Sparse Matrix Wrapper
export type Smatrix = {
  Aii: number[];
  Aij: number[];
  F: number[];
  temp: number[];

  Ncoeffs: number;
  Order: number[];
  Row: number[];
  Ndx: number[];
  XLNZ: number[];
  NZSUB: number[];
  LNZ: number[];
  Degree: number[];
  link: number[];
  first: number[];
};

// Hydraulics Solver Wrapper
export type Hydraul = {
  NodeHead: number[];
  NodeDemand: number[];
  DemandFlow: number[];
  EmitterFlow: number[];
  LinkFlow: number[];
  LinkSetting: number[];
  Htol: number;
  Qtol: number;
  RQtol: number;
  Hexp: number;
  Qexp: number;
  Pexp: number;
  Pmin: number;
  Preq: number;
  Dmult: number;
  Hacc: number;
  FlowChangeLimit: number;
  HeadErrorLimit: number;
  DampLimit: number;
  Viscos: number;
  SpGrav: number;
  Epump: number;
  Dsystem: number;
  Ecost: number;
  Dcost: number;
  Emax: number;
  RelativeError: number;
  MaxHeadError: number;
  MaxFlowChange: number;
  DemandReduction: number;
  RelaxFactor: number;
  P : number[];
  Y: number[];
  Xflow: number[];

  Epat: number;
  DemandModel: number;
  Formflag: number;
  Iterations: number;
  MaxIter: number;
  ExtraIter: number;
  CheckFreq: number;
  MaxCheck: number;
  OpenHflag: number;
  Haltflag: number;
  DeficientNodes: number;

  LinkStatus: StatusType[];
  OldStatus: StatusType[];

  smatrix: Smatrix;
};

// Forward declaration of the Mempool structure defined in mempool.h
// Water Quality Solver Wrapper
export type Quality = {
  Qualflag: number;
  OpenQflag: number;
  Reactflag: number;
  OutOfMemory: number;
  TraceNode: number;
  SortedNodes: number[];

  ChemName: string;
  ChemUnits: string;

  Ctol: number;
  Diffus: number;
  Wbulk: number;
  Wwall: number;
  Wtank: number;
  Wsource: number;
  Rfactor: number;
  Sc: number;
  Bucf: number;
  Tucf: number;
  BulkOrder: number;
  WallOrder: number;
  TankOrder: number;
  Kbulk: number;
  Kwall: number;
  Climit: number;
  SourceQual: number;
  NodeQual: number[];
  PipeRateCoeff: number[];

  SegPool?: unknown; // Mempool

  FreeSeg: Pseg | null;
  FirstSeg: (Pseg | null)[];
  LastSeg: Pseg [];

  FlowDir: FlowDirection[];

  MassBalance: SmassBalance;
};

// Pipe Network Wrapper
export type Network = {
  Nnodes: number;
  Ntanks: number;
  Njuncs: number;
  Nlinks: number;
  Npipes: number;
  Npumps: number;
  Nvalves: number;
  Ncontrols: number;
  Nrules: number;
  Npats: number;
  Ncurves: number;

  Node: Snode[];
  Link: Slink[];
  Tank: Stank[];
  Pump: Spump[];
  Valve: Svalve[];
  Pattern: Spattern[];
  Curve: Scurve[];
  Control: Scontrol[];
  Rule: Srule[];
  NodeHashTable: HashTable;
  LinkHashTable: HashTable;
  Adjlist: (Padjlist | null)[];
};

// Overall Project Wrapper
export type Project = {
  network: Network;
  parser: Parser;
  times: Times;
  report: Report;
  outfile: Outfile;
  rules: Rules;
  hydraul: Hydraul;
  quality: Quality;

  Ucf: number[];

  Openflag: number;
  Warnflag: number;

  Msg: string;
  Title: string[];
  MapFname: string;
  TmpHydFname: string;
  TmpOutFname: string;
  TmpStatFname: string;

  viewprog?: (msg: string) => void;
}; 