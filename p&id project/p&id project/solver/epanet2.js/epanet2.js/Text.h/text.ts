/*
 ******************************************************************************
 Project:      OWA EPANET
 Version:      2.2
 Module:       text.h
 Description:  string constants used throughout EPANET
 Authors:      see AUTHORS
 Copyright:    see AUTHORS
 License:      see LICENSE
 Last Updated: 07/15/2019
 ******************************************************************************
*/

//   export TEXT_H

//----- Summary Report Format Strings ---------------------

export {}

export const LOGO1 =
  "******************************************************************";
export const LOGO2 =
  "*                           E P A N E T                          *";
export const LOGO3 =
  "*                   Hydraulic and Water Quality                  *";
export const LOGO4 =
  "*                   Analysis for Pipe Networks                   *";
export const LOGO5 =
  "*                         Version %d.%d                            *";
export const LOGO6 =
  "******************************************************************";
export const FMT02 = "\n  o Retrieving network data";
export const FMT04 = "\n    Cannot use duplicate file names.";
export const FMT05 = "\n    Cannot open input file ";
export const FMT06 = "\n    Cannot open report file ";
export const FMT07 = "\n    Cannot open output file ";
export const FMT08 = "\n    Cannot open temporary output file";
export const FMT14 = "\n  o Computing hydraulics at hour ";
export const FMT15 = "\n  o Computing water quality at hour ";
export const FMT16 = "\n  o Transferring results to file";
export const FMT17 = "\n  o Writing output report to ";
export const FMT18 = "  Page 1                                    ";
export const FMT19 = "    Input Data File ................... %s";
export const FMT20 = "    Number of Junctions................ %-d";
export const FMT21a = "    Number of Reservoirs............... %-d";
export const FMT21b = "    Number of Tanks ................... %-d";
export const FMT22 = "    Number of Pipes ................... %-d";
export const FMT23 = "    Number of Pumps ................... %-d";
export const FMT24 = "    Number of Valves .................. %-d";
export const FMT25 = "    Headloss Formula .................. %s";
export const FMT25a = "    Nodal Demand Model ................ %s";
export const FMT26 = "    Hydraulic Timestep ................ %-.2f %s";
export const FMT27 = "    Hydraulic Accuracy ................ %-.6f";

export const FMT27a = "    Status Check Frequency ............ %-d";
export const FMT27b = "    Maximum Trials Checked ............ %-d";
export const FMT27c = "    Damping Limit Threshold ........... %-.6f";

export const FMT27d = "    Headloss Error Limit .............. %-.6f %s";
export const FMT27e = "    Flow Change Limit ................. %-.6f %s";

export const FMT28 = "    Maximum Trials .................... %-d";
export const FMT29 = "    Quality Analysis .................. None";
export const FMT30 = "    Quality Analysis .................. %s";
export const FMT31 =
  "    Quality Analysis .................. Trace From Node %s";
export const FMT32 = "    Quality Analysis .................. Age";
export const FMT33 = "    Water Quality Time Step ........... %-.2f min";
export const FMT34 = "    Water Quality Tolerance ........... %-.2f %s";
export const FMT36 = "    Specific Gravity .................. %-.2f";
export const FMT37a = "    Relative Kinematic Viscosity ...... %-.2f";
export const FMT37b = "    Relative Chemical Diffusivity ..... %-.2f";
export const FMT38 = "    Demand Multiplier ................. %-.2f";
export const FMT39 = "    Total Duration .................... %-.2f %s";
export const FMT40 = "    Reporting Criteria:";
export const FMT41 = "       No Nodes";
export const FMT42 = "       All Nodes";
export const FMT43 = "       Selected Nodes";
export const FMT44 = "       No Links";
export const FMT45 = "       All Links";
export const FMT46 = "       Selected Links";
export const FMT47 = "       with %s below %-.2f %s";
export const FMT48 = "       with %s above %-.2f %s";

//----- Status Report Format Strings ----------------------

export const FMT49 = "Hydraulic Status:";
export const FMT50 = "%10s: Tank %s is %s at %-.2f %s";
export const FMT51 = "%10s: Reservoir %s is %s";
export const FMT52 = "%10s: %s %s %s";
export const FMT53 = "%10s: %s %s changed from %s to %s";
export const FMT54 = "%10s: %s %s changed by %s %s control";
export const FMT55 = "%10s: %s %s changed by timer control";
export const FMT56 = "            %s %s setting changed to %-.2f";
export const FMT57 = "            %s %s switched from %s to %s";
export const FMT58 = "%10s: Balanced after %-d trials";
export const FMT59 = "%10s: Unbalanced after %-d trials (flow change = %-.6f)";

export const FMT60a = "            Max. flow imbalance is %.4f %s at Node %s";
export const FMT60b = "            Max. head imbalance is %.4f %s at Link %s";

export const FMT61 = "%10s: Valve %s caused ill-conditioning";
export const FMT62 = "%10s: System ill-conditioned at node %s";
export const FMT63 = "%10s: %s %s changed by rule %s";
export const FMT64 = "%10s: Balancing the network:\n";
export const FMT65 = "            Trial %2d: relative flow change = %-.6f";
export const FMT66 =
  "                      maximum  flow change = %.4f for Link %s";
export const FMT67 =
  "                      maximum  flow change = %.4f for Node %s";
export const FMT68 =
  "                      maximum  head error  = %.4f for Link %s\n";
export const FMT69a =
  "            1 node had its demand reduced by a total of %.2f%%";
export const FMT69b =
  "            %-d nodes had demands reduced by a total of %.2f%%";

//----- Energy Report Table -------------------------------

export const FMT71 = "Energy Usage:";
export const FMT72 =
  "           Usage   Avg.     Kw-hr      Avg.      Peak      Cost";
export const FMT73 =
  "Pump      Factor Effic.     %s        Kw        Kw      /day";
export const FMT74 = "%38s Demand Charge: %9.2f";
export const FMT75 = "%38s Total Cost:    %9.2f";

//----- Node Report Table ---------------------------------

export const FMT76 = "%s Node Results:";
export const FMT77 = "Node Results:";
export const FMT78 = "Node Results at %s hrs:";

//----- Link Report Table ---------------------------------

export const FMT79 = "%s Link Results:";
export const FMT80 = "Link Results:";
export const FMT81 = "Link Results at %s hrs:";
export const FMT82 = "\n\f\n  Page %-d    %60.60s\n";

//----- Progress Messages ---------------------------------

export const FMT100 = "    Retrieving network data ...                   ";
export const FMT101 = "    Computing hydraulics at hour %-10s       ";
export const FMT102 = "    Computing water quality at hour %-10s    ";
export const FMT103 = "    Writing output report ...                     ";
export const FMT106 = "    Transferring results to file ...              ";
export const FMT104 = "Analysis begun %s";
export const FMT105 = "Analysis ended %s";

//----- Rule Error Messages -------------------------------

export const R_ERR201 = "Input Error 201: syntax error in following line of ";
export const R_ERR202 =
  "Input Error 202: illegal numeric value in following line of ";
export const R_ERR203 =
  "Input Error 203: undefined node in following line of ";
export const R_ERR204 =
  "Input Error 204: undefined link in following line of ";
export const R_ERR207 =
  "Input Error 207: attempt to control a CV in following line of ";
export const R_ERR221 =
  "Input Error 221: mis-placed clause in following line of ";

//----- Specific Warning Messages -------------------------

export const WARN01 = "WARNING: System unbalanced at %s hrs.";
export const WARN02 =
  "WARNING: Maximum trials exceeded at %s hrs. System may be unstable.";
export const WARN03a = "WARNING: Node %s disconnected at %s hrs";
export const WARN03b = "WARNING: %d additional nodes disconnected at %s hrs";
export const WARN03c = "WARNING: System disconnected because of Link %s";
export const WARN04 = "WARNING: Pump %s %s at %s hrs.";
export const WARN05 = "WARNING: %s %s %s at %s hrs.";
export const WARN06 = "WARNING: Negative pressures at %s hrs.";

//----- General Warning Messages --------------------------

export const WARN1 = "WARNING: System hydraulically unbalanced.";
export const WARN2 = "WARNING: System may be hydraulically unstable.";
export const WARN3 = "WARNING: System disconnected.";
export const WARN4 = "WARNING: Pumps cannot deliver enough flow or head.";
export const WARN5 = "WARNING: Valves cannot deliver enough flow.";
export const WARN6 = "WARNING: System has negative pressures.";
