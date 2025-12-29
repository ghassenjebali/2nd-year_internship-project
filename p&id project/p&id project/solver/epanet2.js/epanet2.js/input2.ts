import { BIG, CurveType, MAXID, MAXMSG, MAXTOKS, Network, Project, PumpType, Scurve, SectionType, Spattern, Spump, TITLELEN } from "./types.h";
import {juncdata,tankdata,pipedata,pumpdata,valvedata,
    patterndata,curvedata,demanddata,controldata,ruledata,
    sourcedata,emitterdata,qualdata,statusdata,energydata,
    reactdata,mixingdata,reportdata,timedata,optiondata,coordata,vertexdata} from './input3';
import {writeline} from  './report';
import {findnode,findlink,findpattern,findcurve} from './project';
import {hashtable_insert} from './hash';
import { w_AM, w_DAYS, w_HOURS, w_MINUTES, w_PM, w_SECONDS } from "./Text.h/dictionary";
import { ruleerrmsg } from "./rules";
const MAXERRS = 10;      // Max. input errors reported

declare const SectTxt: string[]; // Input section keywords (see ENUMSTXT.H)

// Exported functions
type addnodeID = (n: Network, nodeIndex: number, id: string) => number;
type addlinkID = (n: Network, linkIndex: number, id: string) => number;

// Imported functions
declare const powercurve: (h0: number, h1: number, h2: number, q1: number, q2: number, a: number, b: number, c: number) => number;

// Local functions
type newline = (pr: Project, sect: number, line: string) => number;
type addpattern = (network: Network, id: string) => number;
type addcurve = (network: Network, id: string) => number;
type unlinked = (pr: Project) => number;
type getpumpparams = (pr: Project) => number;
type inperrmsg = (pr: Project, err: number, sect: number, line: string) => void;

const netsize = (pr: Project): number => {
/*
**--------------------------------------------------------------
**  Input:   none
**  Output:  returns error code
**  Purpose: determines number of network objects
**--------------------------------------------------------------
*/
    const parser = pr.parser;

    let line: string; // Line from input data file
    let tok: string;              // First token of line
    let sect: number, newsect: number;      // Input data sections
    let errcode = 0;        // Error code
    let pattern: Spattern;

    // Initialize object counts
    parser.MaxJuncs = 0;
    parser.MaxTanks = 0;
    parser.MaxPipes = 0;
    parser.MaxPumps = 0;
    parser.MaxValves = 0;
    parser.MaxControls = 0;
    parser.MaxRules = 0;
    parser.MaxCurves = 0;
    sect = -1;


    // Add a "dummy" time pattern with index of 0 and a single multiplier
    // of 1.0 to be used by all demands not assigned a pattern
    pr.network.Npats = -1;
    errcode = addpattern(pr.network, "");
    if (errcode) return errcode;
    pattern = pr.network.Pattern[0];
    pattern.Length = 1;
    pattern.F = [1.0];
    parser.MaxPats = pr.network.Npats;

    // Make a pass through input file counting number of each object
    if (parser.InFile == null) return 0;
    // Note: File reading logic would need to be adapted for TypeScript/JavaScript environment
    
    parser.MaxNodes = parser.MaxJuncs + parser.MaxTanks;
    parser.MaxLinks = parser.MaxPipes + parser.MaxPumps + parser.MaxValves;
    if (parser.MaxPats < 1) parser.MaxPats = 1;
    if (!errcode)
    {
        if (parser.MaxJuncs < 1)       errcode = 223; // Not enough nodes
        else if (parser.MaxTanks == 0) errcode = 224; // No tanks
    }
    return errcode;
};

const readdata = (pr: Project): number => {
/*
**--------------------------------------------------------------
**  Input:   none
**  Output:  returns error code
**  Purpose: reads contents of input data file
**--------------------------------------------------------------
*/
    const net = pr.network;
    const parser = pr.parser;

    let line: string,  // Line from input data file
         wline: string; // Working copy of input line
    let  sect: number, newsect: number,      // Data sections
         errcode = 0,        // Error code
         inperr: number, errsum: number;     // Error code & total error count

    // Allocate input buffer
    parser.X = new Array(MAXTOKS).fill(0);
    if (errcode) return errcode;

    // Initialize actual number of network components
    parser.Ntitle = 0;
    net.Nnodes = 0;
    net.Njuncs = 0;
    net.Ntanks = 0;
    net.Nlinks = 0;
    net.Npipes = 0;
    net.Npumps = 0;
    net.Nvalves = 0;
    net.Ncontrols = 0;
    net.Nrules = 0;

    // Patterns & Curves were created previously in netsize()
    parser.MaxPats = net.Npats;
    parser.MaxCurves = net.Ncurves;
    parser.PrevPat = null;
    parser.PrevCurve = null;

    // Initialize full line comment, input data section and error count
    parser.LineComment = '';
    sect = -1;
    errsum = 0;

    // Read each line from input file
    // Note: File reading logic would need to be adapted for TypeScript/JavaScript environment

    // Check for errors
    if (errsum > 0) errcode = 200;

    // Check for unlinked nodes
    if (!errcode) errcode = unlinked(pr);

    // Determine pump curve parameters
    if (!errcode) errcode = getpumpparams(pr);

    // Free input buffer
    parser.X = [];
    return errcode;
};

const newline = (pr: Project, sect: number, line: string): number => {
/*
**--------------------------------------------------------------
**  Input:   sect  = current section of input file
**           *line = line read from input file
**  Output:  returns error code or 0 if no error found
**  Purpose: processes a new line of data from input file
**
**  Note: The xxxdata() functions appear in INPUT3.c.
**--------------------------------------------------------------
*/
    const parser = pr.parser;
    let n: number;

    switch (sect)
    {
        case  SectionType._TITLE:
          if (parser.Ntitle < 3)
          {
              n = line.length;
              if (line[n - 1] == '\n')
              line = line.substring(0, n - 1);
              pr.Title[parser.Ntitle] = line.substring(0, TITLELEN);
              parser.Ntitle++;
          }
          return 0;
        case  SectionType._JUNCTIONS:   return (juncdata(pr));
        case  SectionType._RESERVOIRS:
        case  SectionType._TANKS:       return (tankdata(pr));
        case  SectionType._PIPES:       return (pipedata(pr));
        case  SectionType._PUMPS:       return (pumpdata(pr));
        case  SectionType._VALVES:      return (valvedata(pr));
        case  SectionType._PATTERNS:    return (patterndata(pr));
        case  SectionType._CURVES:      return (curvedata(pr));
        case  SectionType._DEMANDS:     return (demanddata(pr));
        case  SectionType._CONTROLS:    return (controldata(pr));
        case  SectionType._RULES:
          if (ruledata(pr) > 0)
          {
              ruleerrmsg(pr);
              return 200;
          }
          else return 0;
        case  SectionType._SOURCES:     return (sourcedata(pr));
        case  SectionType._EMITTERS:    return (emitterdata(pr));
        case  SectionType._QUALITY:     return (qualdata(pr));
        case  SectionType._STATUS:      return (statusdata(pr));
        case  SectionType._ROUGHNESS:   return (0);
        case  SectionType._ENERGY:      return (energydata(pr));
        case  SectionType._REACTIONS:   return (reactdata(pr));
        case  SectionType._MIXING:      return (mixingdata(pr));
        case  SectionType._REPORT:      return (reportdata(pr));
        case  SectionType._TIMES:       return (timedata(pr));
        case  SectionType._OPTIONS:     return (optiondata(pr));
        case  SectionType._COORDS:      return (coordata(pr));
        case  SectionType._VERTICES:    return (vertexdata(pr));

        // Data in these sections are not used for any computations
        case  SectionType._LABELS:
        case  SectionType._TAGS:
        case  SectionType._BACKDROP:
          return (0);
    }
    return 201;
};

const getpumpparams = (pr: Project): number => {
/*
**-------------------------------------------------------------
**  Input:   none
**  Output:  returns error code
**  Purpose: computes pump curve coefficients for all pumps
**--------------------------------------------------------------
*/
    const net = pr.network;
    let i: number, k: number, errcode = 0;
    let errmsg: string;

    for (i = 1; i <= net.Npumps; i++)
    {
        errcode = updatepumpparams(pr, i);
        if (errcode)
        {
            k = net.Pump[i].Link;
            pr.Msg = `Error ${errcode}: ${geterrmsg(errcode, errmsg)} ${net.Link[k].ID}`;
            writeline(pr, pr.Msg);
            return 200;
        }
    }
    return 0;
};

const updatepumpparams = (pr: Project, pumpindex: number): number => {
/*
**-------------------------------------------------------------
**  Input:   pumpindex = index of a pump
**  Output:  returns error code
**  Purpose: computes & checks a pump's head curve coefficients
**--------------------------------------------------------------
*/
    const net = pr.network;
    let pump: Spump;
    let curve: Scurve;

    let m: number;
    let curveindex: number;
    let npts = 0;
    let errcode = 0;
    let a: number;
    let b: number;
    let c: number;
    let h0 = 0.0;
    let h1 = 0.0;
    let h2 = 0.0;
    let q1 = 0.0;
    let q2 = 0.0;

    pump = net.Pump[pumpindex];
    if (pump.Ptype == PumpType.CONST_HP)  // Constant Hp pump
    {
        pump.H0 = 0.0;
        pump.R = -8.814 * net.Link[pump.Link].Km;
        pump.N = -1.0;
        pump.Hmax = BIG; // No head limit
        pump.Qmax = BIG; // No flow limit
        pump.Q0 = 1.0;   // Init. flow = 1 cfs
        return errcode;
    }

    else if (pump.Ptype == PumpType.NOCURVE) // Pump curve specified
    {
        curveindex = pump.Hcurve;
        if (curveindex == 0) return 226;
        curve = net.Curve[curveindex];
        curve.Type =  CurveType.PUMP_CURVE;
        npts = curve.Npts;

        // Generic power function curve
        if (npts == 1)
        {
            pump.Ptype = PumpType.POWER_FUNC;
            q1 = curve.X[0];
            h1 = curve.Y[0];
            h0 = 1.33334 * h1;
            q2 = 2.0 * q1;
            h2 = 0.0;
        }

        // 3 point curve with shutoff head
        else if (npts == 3 && curve.X[0] == 0.0)
        {
            pump.Ptype = PumpType.POWER_FUNC;
            h0 = curve.Y[0];
            q1 = curve.X[1];
            h1 = curve.Y[1];
            q2 = curve.X[2];
            h2 = curve.Y[2];
        }

        // Custom pump curve
        else
        {
            pump.Ptype = PumpType.CUSTOM;
            for (m = 1; m < npts; m++)
            {
                if (curve.Y[m] >= curve.Y[m - 1]) return 227;
            }
            pump.Qmax = curve.X[npts - 1];
            pump.Q0 = (curve.X[0] + pump.Qmax) / 2.0;
            pump.Hmax = curve.Y[0];
        }

        // Compute shape factors & limits of power function curves
        if (pump.Ptype == PumpType.POWER_FUNC)
        {
            if (!powercurve(h0, h1, h2, q1, q2, a, b, c)) return 227;
            else
            {
                pump.H0 = -a;
                pump.R = -b;
                pump.N = c;
                pump.Q0 = q1;
                pump.Qmax = Math.pow((-a / b), (1.0 / c));
                pump.Hmax = h0;
            }
        }
    }
    return 0;
};


const addnodeID = (net: Network, n: number, id: string): number => {
/*
**-------------------------------------------------------------
**  Input:   n = node index
**           id = ID label
**  Output:  returns 0 if ID already in use, 1 if not
**  Purpose: adds a node ID to the Node Hash Table
**--------------------------------------------------------------
*/
    if (findnode(net,id))
      return 215;  // duplicate id
    if (id.length > MAXID)
      return 252;  // invalid format (too long)
    net.Node[n].ID = id.substring(0, MAXID);
    hashtable_insert(net.NodeHashTable, net.Node[n].ID, n);
    return 0;
};

const addlinkID = (net: Network, n: number, id: string): number => {
/*
**-------------------------------------------------------------
**  Input:   n = link index
**           id = ID label
**  Output:  returns 0 if ID already in use, 1 if not
**  Purpose: adds a link ID to the Link Hash Table
**--------------------------------------------------------------
*/
    if (findlink(net,id))
      return 215;  // duplicate id
    if (id.length > MAXID)
      return 252; // invalid formt (too long);
    net.Link[n].ID = id.substring(0, MAXID);
    hashtable_insert(net.LinkHashTable, net.Link[n].ID, n);
    return 0;
};

const addpattern = (network: Network, id: string): number => {
/*
**-------------------------------------------------------------
**  Input:   id = pattern ID label
**  Output:  returns error code
**  Purpose: adds a new pattern to the database
**--------------------------------------------------------------
*/
    let n = network.Npats;
    let pattern: Spattern;

    // Check if pattern was already created
    if (n > 0)
    {
        if (id === network.Pattern[n].ID) return 0;
        if (findpattern(network, id) > 0) return 0;
    }
    if (id.length > MAXID) return 252;

    // Update pattern count & add a new pattern to the database
    n = n + 2;
    // In TypeScript, we would resize the array differently
    network.Pattern = [...network.Pattern, ...new Array(2).fill(null).map(() => ({
        ID: '',
        Comment: null,
        Length: 0,
        F: null
    }))];
    if (network.Pattern == null) return 101;
    (network.Npats)++;

    // Initialize the pattern
    pattern = network.Pattern[network.Npats];
    pattern.ID = id.substring(0, MAXID);
    pattern.Comment = null;
    pattern.Length = 0;
    pattern.F = null;
    return 0;
};

const addcurve = (network: Network, id: string): number => {
/*
**-------------------------------------------------------------
**  Input:   id = curve ID label
**  Output:  returns error code
**  Purpose: adds a new curve to the database
**--------------------------------------------------------------
*/
    let n = network.Ncurves;
    let curve: Scurve;

    // Check if was already created
    if (n > 0)
    {
        if (id === network.Curve[n].ID) return 0;
        if (findcurve(network, id) > 0) return 0;
    }
    if (id.length > MAXID) return 252;

    n = n + 2;
    // In TypeScript, we would resize the array differently
    network.Curve = [...network.Curve, ...new Array(2).fill(null).map(() => ({
        ID: '',
        Type: GENERIC_CURVE,
        Comment: null,
        Capacity: 0,
        Npts: 0,
        X: null,
        Y: null
    }))];
    if (network.Curve == null) return 101;
    (network.Ncurves)++;

    // Initialize the curve
    curve = network.Curve[network.Ncurves];
    curve.ID = id.substring(0, MAXID);
    curve.Type = GENERIC_CURVE;
    curve.Comment = null;
    curve.Capacity = 0;
    curve.Npts = 0;
    curve.X = null;
    curve.Y = null;
    return 0;
};
const unlinked = (pr: Project): number => {
/*
**--------------------------------------------------------------
** Input:   none
** Output:  returns error code if any unlinked junctions found
** Purpose: checks for unlinked junctions in network
**
** NOTE: unlinked tanks have no effect on computations.
**--------------------------------------------------------------
*/
    const net = pr.network;
    let marked: number[];
    let i: number, err: number, errcode: number;

    errcode = 0;
    err = 0;

    // Create an array to record number of links incident on each node
    marked = new Array(net.Nnodes + 1).fill(0);
    if (errcode) return errcode;

    // Mark end nodes of each link
    for (i = 1; i <= net.Nlinks; i++)
    {
        marked[net.Link[i].N1]++;
        marked[net.Link[i].N2]++;
    }

    // Check each junction
    for (i = 1; i <= net.Njuncs; i++)
    {
        // If not marked then error
        if (marked[i] == 0)
        {
            err++;
            pr.Msg = `Error 233: ${geterrmsg(233, pr.Msg)} ${net.Node[i].ID}`;
            writeline(pr, pr.Msg);
        }
        if (err >= MAXERRS) break;
    }
    if (err > 0) errcode = 200;
    return errcode;
};

const findmatch = (line: string, keyword: string[]): number => {
/*
**--------------------------------------------------------------
**  Input:   *line      = line from input file
**           *keyword[] = list of NULL terminated keywords
**  Output:  returns index of matching keyword or
**           -1 if no match found
**  Purpose: determines which keyword appears on input line
**--------------------------------------------------------------
*/
    let i = 0;
    while (keyword[i] != null)
    {
        if (match(line, keyword[i])) return i;
        i++;
    }
    return -1;
};

const match = (str: string, substr: string): number => {
/*
**--------------------------------------------------------------
**  Input:   *str    = string being searched
**           *substr = substring being searched for
**  Output:  returns 1 if substr found in str, 0 if not
**  Purpose: sees if substr matches any part of str
**
**      (Not case sensitive)
**--------------------------------------------------------------
*/
    let i: number, j: number;

    // Fail if substring is empty
    if (!substr[0]) return 0;

    // Skip leading blanks of str
    for (i = 0; i < str.length; i++)
    {
        if (str[i] != ' ') break;
    }

    // Check if substr matches remainder of str
    for (j = 0; j < substr.length; i++, j++)
    {
        if (i >= str.length || str[i].toUpperCase() !== substr[j].toUpperCase()) return 0;
    }
    return 1;
};

const gettokens = (s: string, Tok: string[], maxToks: number, comment: string): number => {
/*
 **--------------------------------------------------------------
 **  Input:   *s = string to be tokenized
 **  Output:  returns number of tokens in s
 **  Purpose: scans string for tokens, saving pointers to them
 **           in module global variable Tok[]
 **
 ** Tokens can be separated by the characters listed in SEPSTR
 ** (spaces, tabs, newline, carriage return) which is defined
 ** in TYPES.H. Text between quotes is treated as a single token.
 **--------------------------------------------------------------
 */
    let  n: number;
    let len: number, m: number;
    let c: number, c2: number;

    // clear comment
    comment = '';

    // Begin with no tokens
    for (n=0; n<maxToks; n++) Tok[n] = null;
    n = 0;

    // Truncate s at start of comment
    c = s.indexOf(';');
    if (c >= 0)
    {
        c2 = c+1;
        if (c2 < s.length)
        {
            // there is a comment here, after the semi-colon.
            let commentPart = s.substring(c2);
            len = commentPart.length;
            if (len > 0)
            {
                len = commentPart.search(/[\n\r]/);
                if (len < 0) len = commentPart.length;
                len = Math.min(len, MAXMSG);
                comment = commentPart.substring(0, len);
            }
        }
        s = s.substring(0, c);
    }
    len = s.length;

    // Scan s for tokens until nothing left
    while (len > 0 && n < MAXTOKS)
    {   
        m = s.search(/[ \t\n\r]/);     // Find token length
        if (m < 0) m = len;
        if (m == len)                   // s is last token
        {
            Tok[n] = s;
            n++;
            break;
        }
        len -= m+1;                     // Update length of s
        if (m == 0) s = s.substring(1);                // No token found
        else
        {
            if (s[0] == '"')              // Token begins with quote
            {
                s = s.substring(1);                           // Start token after quote
                m = s.search(/["\n\r]/);  // Find end quote (or EOL)
                if (m < 0) m = s.length;
            }
            Tok[n] = s.substring(0, m);                 // Save pointer to token
            n++;                         // Update token count
            s = s.substring(m+1);                    // Begin next token
        }
    }
    return n;
};

const hour = (time: string, units: string): number => {
/*
**---------------------------------------------------------
**  Input:   *time  = string containing a time value
**           *units = string containing time units
**  Output:  returns numerical value of time in hours,
**           or -1 if an error occurs
**  Purpose: converts time from units to hours
**---------------------------------------------------------
*/
    let n: number;
    let y: number[] = [0.0, 0.0, 0.0];
    let parts: string[];

    // Separate clock time into hrs, min, sec
    parts = time.split(':');
    for (n = 0; n < Math.min(parts.length, 3); n++) {
        const floatVal = parseFloat(parts[n]);
        if (isNaN(floatVal)) return -1.0;
        y[n] = floatVal;
    }

    // If decimal time with units attached then convert to hours
    if (parts.length == 1)
    {
        if (units.length == 0)      return (y[0]);
        if (match(units, w_SECONDS)) return (y[0] / 3600.0);
        if (match(units, w_MINUTES)) return (y[0] / 60.0);
        if (match(units, w_HOURS))   return (y[0]);
        if (match(units, w_DAYS))    return (y[0] * 24.0);
    }

    // Convert hh:mm:ss format to decimal hours
    if (parts.length > 1) y[0] = y[0] + y[1] / 60.0 + y[2] / 3600.0;

    // If am/pm attached then adjust hour accordingly
    // (12 am is midnight, 12 pm is noon)
    if (units.length == 0) return y[0];
    if (match(units, w_AM))
    {
        if (y[0] >= 13.0) return -1.0;
        if (y[0] >= 12.0) return (y[0] - 12.0);
        else              return (y[0]);
    }
    if (match(units, w_PM))
    {
        if (y[0] >= 13.0) return -1.0;
        if (y[0] >= 12.0) return y[0];
        else              return (y[0] + 12.0);
    }
    return -1.0;
};

const getfloat = (s: string, y: number): number => {
/*
**-----------------------------------------------------------
**  Input:   *s = character string
**  Output:  *y = floating point number
**           returns 1 if conversion successful, 0 if not
**  Purpose: converts string to floating point number
**-----------------------------------------------------------
*/
    const parsed = parseFloat(s);
    if (isNaN(parsed)) return 0;
    y = parsed;
    return 1;
};

const setreport = (pr: Project, s: string): number => {
/*
**-----------------------------------------------------------
**  Input:   *s = report format command
**  Output:  none
**  Returns: error code
**  Purpose: processes a report formatting command
**           issued by the ENsetreport function
**-----------------------------------------------------------
*/
    const parser = pr.parser;
    parser.Ntokens = gettokens(s, parser.Tok, MAXTOKS, parser.Comment);
    return reportdata(pr);
};

const inperrmsg = (pr: Project, err: number, sect: number, line: string): void => {
/*
**-------------------------------------------------------------
**  Input:   err   = error code
**           sect  = input data section
**           *line = line from input file
**  Output:  none
**  Purpose: displays input reader error message
**-------------------------------------------------------------
*/
    const parser = pr.parser;

    let errStr = "";
    let tok: string;

    // Get token associated with input error
    if (parser.ErrTok >= 0) tok = parser.Tok[parser.ErrTok];
    else tok = "";

    // write error message to report file
    pr.Msg = `Error ${err}: ${geterrmsg(err, errStr)} ${tok} in ${SectTxt[sect]} section:`;
    writeline(pr, pr.Msg);

    // Echo input line
    writeline(pr, line);
};