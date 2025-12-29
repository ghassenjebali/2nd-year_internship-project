/*
******************************************************************************
Project:      OWA EPANET
Version:      2.2
Module:       input1.c
Description:  retrieves network data from an EPANET input file
Authors:      see AUTHORS
Copyright:    see AUTHORS
License:      see LICENSE
Last Updated: 07/08/2019
******************************************************************************
*/

import { FlowUnitsType, HydFiletype, MAXFNAME, MAXID, MISSING, PressureUnitsType, Project, StatisticType, TITLELEN, UnitsType } from "./types.h";

const MAXITER = 200;
const HACC = 0.001;
const HTOL = 0.0005;
const QTOL = 0.0001;
const AGETOL = 0.01;
const CHEMTOL = 0.01;
const PAGESIZE = 0;
const SPGRAV = 1.0;
const EPUMP = 75;
const DEFPATID = "1";
const RQTOL = 1E-7;
const CHECKFREQ = 2;
const MAXCHECK = 10;
const DAMPLIMIT = 0;




// Defined in ENUMSTXT.H (assuming these are external or will be defined elsewhere)
declare const Fldname: string[];
declare const RptFlowUnitsTxt: string[][];



// Assuming these functions are defined elsewhere or will be converted later
type setdefaults=(pr: Project)=> void;
type initreport=(rpt: any)=> void;
type readdata=(pr: Project)=> number;
type adjustdata=(pr: Project)=> void;
type initunits=(pr: Project)=> void;
type inittanks=(pr: Project)=> number;
type convertunits=(pr: Project)=> void;
type geterrmsg=(code: number, msg: string)=> string;
type writeline=(pr: Project, msg: string)=> void;

const getdata = (pr: Project): number => {
  let errcode = 0;

  // Assign default data values & reporting options
  setdefaults(pr);
  initreport(pr.report);

  // Read in network data
  rewind(pr.parser.InFile);
  ERRCODE(readdata(pr));
  

  // Adjust data and convert it to internal units
  if (!errcode) adjustdata(pr);
  if (!errcode) initunits(pr);
  errcode = inittanks(pr);
  if (!errcode) convertunits(pr);
  return errcode;
}





const setdefaults = (pr: Project): void => {
  const parser = pr.parser;
  const rpt = pr.report;
  const hyd = pr.hydraul;
  const qual = pr.quality;
  const time = pr.times;
  const out = pr.outfile;

  // Assuming TITLELEN, MAXFNAME, MAXID, t_CHEMICAL, u_MGperL are defined elsewhere
  // Using string assignment directly, assuming these are string properties
  pr.Title[0] = "".substring(0, TITLELEN);
  pr.Title[1] = "".substring(0, TITLELEN);
  pr.Title[2] = "".substring(0, TITLELEN);
  out.HydFname = "".substring(0, MAXFNAME);
  pr.MapFname = "".substring(0, MAXFNAME);
  qual.ChemName = "t_CHEMICAL".substring(0, MAXID);
  qual.ChemUnits = "u_MGperL".substring(0, MAXID);
  parser.DefPatID = DEFPATID;

  pr.Warnflag = 0; // Assuming FALSE is boolean false
  parser.Unitsflag = UnitsType.US; // Assuming US is 0, replace with actual enum/const
  parser.Flowflag = FlowUnitsType.GPM;  // Assuming GPM is 0, replace with actual enum/const
  parser.Pressflag = PressureUnitsType.PSI;  // Assuming PSI is 0, replace with actual enum/const
  parser.DefPat = 0;
  out.Hydflag = HydFiletype.SCRATCH; // Assuming SCRATCH is 0, replace with actual enum/const
  rpt.Tstatflag = StatisticType.SERIES;  // Assuming SERIES is 0, replace with actual enum/const

  hyd.Formflag = HW; // Assuming HW is 0, replace with actual enum/const
  hyd.Htol = HTOL;
  hyd.Qtol = QTOL;
  hyd.Hacc = HACC;
  hyd.FlowChangeLimit = 0.0;
  hyd.HeadErrorLimit = 0.0;
  hyd.DemandModel = DDA; // Assuming DDA is 0, replace with actual enum/const
  hyd.Pmin = 0.0;
  hyd.Preq = MINPDIFF; // Assuming MINPDIFF is 0, replace with actual enum/const
  hyd.Pexp = 0.5;
  hyd.MaxIter = MAXITER;
  hyd.ExtraIter = -1;
  hyd.Viscos = MISSING; // Assuming MISSING is 0, replace with actual enum/const
  hyd.SpGrav = SPGRAV;
  hyd.Epat = 0;
  hyd.Ecost = 0.0;
  hyd.Dcost = 0.0;
  hyd.Epump = EPUMP;
  hyd.Emax = 0.0;
  hyd.Qexp = 2.0;
  hyd.Dmult = 1.0;
  hyd.RQtol = RQTOL;
  hyd.CheckFreq = CHECKFREQ;
  hyd.MaxCheck = MAXCHECK;
  hyd.DampLimit = DAMPLIMIT;

  qual.Qualflag = 0; // Assuming NONE is 0, replace with actual enum/const
  qual.Ctol = MISSING; // Assuming MISSING is 0, replace with actual enum/const
  qual.TraceNode = 0;
  qual.BulkOrder = 1.0;
  qual.WallOrder = 1.0;
  qual.TankOrder = 1.0;
  qual.Kbulk = 0.0;
  qual.Kwall = 0.0;
  qual.Climit = 0.0;
  qual.Diffus = MISSING; // Assuming MISSING is 0, replace with actual enum/const
  qual.Rfactor = 0.0;
  qual.MassBalance .ratio= 0.0 ; // Assuming MassBalance is an object with a ratio property

  time.Dur = 0;
  time.Tstart = 0;
  time.Pstart = 0;
  time.Hstep = 3600;
  time.Qstep = 0;
  time.Pstep = 3600;
  time.Rstep = 3600;
  time.Rulestep = 0;
  time.Rstart = 0;
}




const initreport = (rpt: Report): void => {
  // Assuming MAXFNAME, MAXVAR, MAXID, Fldname, SQR, BIG, FRICTION, DEMAND, QUALITY, FLOW, HEADLOSS are defined elsewhere
  rpt.Rpt2Fname = "".substring(0, MAXFNAME);

  // Initialize general reporting options
  rpt.PageSize = PAGESIZE;
  rpt.Summaryflag = true; // Assuming TRUE is boolean true
  rpt.Messageflag = true; // Assuming TRUE is boolean true
  rpt.Statflag = false; // Assuming FALSE is boolean false
  rpt.Energyflag = false; // Assuming FALSE is boolean false
  rpt.Nodeflag = 0;
  rpt.Linkflag = 0;

  // Initialize options for each reported variable field
  rpt.Field = []; // Initialize the array
  for (let i = 0; i < 100; i++) { // Assuming MAXVAR is 100, replace with actual value
    rpt.Field[i] = {
      Name: Fldname[i].substring(0, MAXID),
      Enabled: false, // Assuming FALSE is boolean false
      Precision: 2,
      RptLim: [Infinity, -Infinity], // Assuming SQR(BIG) is Infinity, and -SQR(BIG) is -Infinity
    };
  }
  rpt.Field[/*FRICTION*/ 0].Precision = 3; // Placeholder for FRICTION index

  // Set default set of variables reported on
  for (let i = /*DEMAND*/ 0; i <= /*QUALITY*/ 0; i++) { // Placeholder for DEMAND and QUALITY indices
    rpt.Field[i].Enabled = true;
  }
  for (let i = /*FLOW*/ 0; i <= /*HEADLOSS*/ 0; i++) { // Placeholder for FLOW and HEADLOSS indices
    rpt.Field[i].Enabled = true;
  }
}




const adjustdata = (pr: Project): void => {
  const net = pr.network;
  const hyd = pr.hydraul;
  const qual = pr.quality;
  const time = pr.times;
  const parser = pr.parser;
  const rpt = pr.report;

  let i: number;
  let ucf: number; // Unit conversion factor
  let demand: Pdemand | null; // Pointer to demand record
  let link: Slink;
  let node: Snode;
  let tank: Stank;

  // Use 1 hr pattern & report time step if none specified
  if (time.Pstep <= 0) time.Pstep = 3600;
  if (time.Rstep === 0) time.Rstep = time.Pstep;

  // Hydraulic time step cannot be greater than pattern or report time step
  if (time.Hstep <= 0) time.Hstep = 3600;
  if (time.Hstep > time.Pstep) time.Hstep = time.Pstep;
  if (time.Hstep > time.Rstep) time.Hstep = time.Rstep;

  // Report start time cannot be greater than simulation duration
  if (time.Rstart > time.Dur) time.Rstart = 0;

  // No water quality analysis for single period run
  if (time.Dur === 0) qual.Qualflag = NONE;

  // If no quality timestep, then make it 1/10 of hydraulic timestep
  if (time.Qstep === 0) time.Qstep = time.Hstep / 10;

  // If no rule time step then make it 1/10 of hydraulic time step
  // but not greater than hydraulic time step
  if (time.Rulestep === 0) time.Rulestep = time.Hstep / 10;
  time.Rulestep = MIN(time.Rulestep, time.Hstep);

  // Quality timestep cannot exceed hydraulic timestep
  time.Qstep = MIN(time.Qstep, time.Hstep);

  // If no quality tolerance, then use default values
  if (qual.Ctol === MISSING) {
    if (qual.Qualflag === AGE) qual.Ctol = AGETOL;
    else qual.Ctol = CHEMTOL;
  }

  // Determine units system based on flow units
  switch (parser.Flowflag) {
    case LPS:
    case LPM:
    case MLD:
    case CMH:
    case CMD:
      parser.Unitsflag = SI;
      break;
    default:
      parser.Unitsflag = US;
  }

  // Revise pressure units depending on flow units
  if (parser.Unitsflag !== SI) parser.Pressflag = PSI;
  else if (parser.Pressflag === PSI) parser.Pressflag = METERS;

  // Store value of viscosity & diffusivity
  ucf = 1.0;
  if (parser.Unitsflag === SI) ucf = SQR(MperFT);
  if (hyd.Viscos === MISSING) {
    hyd.Viscos = VISCOS;
  } else if (hyd.Viscos > 1.e-3) {
    hyd.Viscos = hyd.Viscos * VISCOS;
  } else hyd.Viscos = hyd.Viscos / ucf;
  if (qual.Diffus === MISSING) {
    qual.Diffus = DIFFUS;
  } else if (qual.Diffus > 1.e-4) {
    qual.Diffus = qual.Diffus * DIFFUS;
  } else qual.Diffus = qual.Diffus / ucf;

  // Set exponent in head loss equation and adjust flow-resistance tolerance.
  if (hyd.Formflag === HW) hyd.Hexp = 1.852;
  else hyd.Hexp = 2.0;

  // See if default reaction coeffs. apply
  for (i = 1; i <= net.Nlinks; i++) {
    link = net.Link[i];
    if (link.Type > PIPE) continue;
    if (link.Kb === MISSING) link.Kb = qual.Kbulk;
    if (link.Kw === MISSING) {
      if (qual.Rfactor === 0.0) link.Kw = qual.Kwall;
      else if (link.Kc > 0.0 && link.Diam > 0.0) {
        if (hyd.Formflag === HW) link.Kw = qual.Rfactor / link.Kc;
        if (hyd.Formflag === DW) {
          link.Kw = qual.Rfactor / ABS(Math.log(link.Kc / link.Diam));
        }
        if (hyd.Formflag === CM) link.Kw = qual.Rfactor * link.Kc;
      } else link.Kw = 0.0;
    }
  }
  for (i = 1; i <= net.Ntanks; i++) {
    tank = net.Tank[i];
    if (tank.Kb === MISSING) tank.Kb = qual.Kbulk;
  }

  // Use default pattern if none assigned to a demand
  parser.DefPat = findpattern(net, parser.DefPatID);
  if (parser.DefPat > 0) {