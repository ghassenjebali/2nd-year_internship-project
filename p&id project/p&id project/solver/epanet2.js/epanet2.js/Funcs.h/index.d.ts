/**
 * TypeScript declarations transformed from funcs.h
 * Original: OWA EPANET Version 2.2
 * Description: Function declarations for various EPANET modules
 * Last Updated: Transformed to TypeScript
 */

// Custom type definitions (placeholders for C structs/types)
interface Project {}
interface Network {}
interface Snode {}
interface Slink {}
interface Scurve {}
interface Parser {}
interface Report {}
interface StatusType {}
interface Spremise {}
interface Saction {}
type Pdemand = any;

// ------- PROJECT.C ------------

declare function initpointers(project: Project): void;
declare function allocdata(project: Project): number;
declare function freedata(project: Project): void;

declare function openfiles(project: Project, file1: string, file2: string, file3: string): number;
declare function openhydfile(project: Project): number;
declare function openoutfile(project: Project): number;
declare function closeoutfile(project: Project): void;

export declare function buildadjlists(network: Network): number;
export declare function freeadjlists(network: Network): void;

declare function incontrols(project: Project, param1: number, param2: number): number;
declare function valvecheck(project: Project, param1: number, param2: number, param3: number, param4: number): number;
declare function findnode(network: Network, name: string): number;
declare function findlink(network: Network, name: string): number;
declare function findtank(network: Network, id: number): number;
declare function findvalve(network: Network, id: number): number;
export declare function findpump(network: Network, id: number): number;
declare function findpattern(network: Network, name: string): number;
declare function findcurve(network: Network, name: string): number;

declare function finddemand(demand: Pdemand, id: number): Pdemand;
declare function adddemand(node: Snode, value: number, patternId: number, category: string): number;
declare function freedemands(node: Snode): void;

declare function addlinkvertex(link: Slink, x: number, y: number): number;
declare function freelinkvertices(link: Slink): void;

declare function adjustpatterns(network: Network, count: number): void;
declare function adjustcurves(network: Network, count: number): void;
declare function adjustpumpparams(project: Project, id: number): number;
declare function resizecurve(curve: Scurve, size: number): number;

declare function getcomment(network: Network, type: number, id: number, comment: string): number;
declare function setcomment(network: Network, type: number, id: number, comment: string): number;

declare function namevalid(name: string): number;
declare function getTmpName(name: string): void;
declare function xstrcpy(dest: string[], src: string, n: number): string;
declare function strcomp(str1: string, str2: string): number;
declare function interp(n: number, x: number[], y: number[], value: number): number;
declare function geterrmsg(code: number, msg: string): string;
declare function errmsg(project: Project, code: number): void;
declare function writewin(vp: (msg: string) => void, msg: string): void;

// ------- INPUT1.C ----------------

declare function getdata(project: Project): number;
declare function setdefaults(project: Project): void;
declare function initreport(report: Report): void;
declare function adjustdata(project: Project): void;
declare function inittanks(project: Project): number;
declare function initunits(project: Project): void;
declare function convertunits(project: Project): void;

//-------- INPUT2.C -----------------

declare function netsize(project: Project): number;
declare function readdata(project: Project): number;
declare function updatepumpparams(project: Project, id: number): number;
declare function findmatch(str: string, list: string[]): number;
declare function match(str1: string, str2: string): number;
declare function gettokens(line: string, tokens: string[], maxTokens: number, delimiters: string): number;
declare function getfloat(str: string, value: number): number;
declare function hour(timeStr: string, format: string): number;
declare function setreport(project: Project, option: string): number;

// ------- INPUT3.C -----------------

declare function juncdata(project: Project): number;
declare function tankdata(project: Project): number;
declare function pipedata(project: Project): number;
declare function pumpdata(project: Project): number;
declare function valvedata(project: Project): number;
declare function patterndata(project: Project): number;
declare function curvedata(project: Project): number;
declare function coordata(project: Project): number;
declare function demanddata(project: Project): number;
declare function controldata(project: Project): number;
declare function energydata(project: Project): number;
declare function sourcedata(project: Project): number;
declare function emitterdata(project: Project): number;
declare function qualdata(project: Project): number;
declare function reactdata(project: Project): number;
declare function mixingdata(project: Project): number;
declare function statusdata(project: Project): number;
declare function reportdata(project: Project): number;
declare function timedata(project: Project): number;
declare function optiondata(project: Project): number;
declare function vertexdata(project: Project): number;

// ------- RULES.C ------------------

declare function initrules(project: Project): void;
declare function addrule(parser: Parser, rule: string): void;
declare function deleterule(project: Project, id: number): void;
declare function allocrules(project: Project): number;
declare function freerules(project: Project): void;
declare function ruledata(project: Project): number;
declare function ruleerrmsg(project: Project): void;
declare function adjustrules(project: Project, param1: number, param2: number): void;
declare function adjusttankrules(project: Project): void;
declare function getpremise(premise: Spremise, id: number): Spremise;
declare function getaction(action: Saction, id: number): Saction;
declare function writerule(project: Project, file: any, id: number): number;
declare function checkrules(project: Project, time: number): number;

// ------- REPORT.C -----------------

declare function clearreport(project: Project): number;
declare function copyreport(project: Project, filename: string): number;
declare function writereport(project: Project): number;
declare function writelogo(project: Project): void;
declare function writesummary(project: Project): void;
declare function writehydstat(project: Project, param1: number, param2: number): void;
declare function writeheader(project: Project, param1: number, param2: number): void;
declare function writeline(project: Project, line: string): void;
declare function writerelerr(project: Project, param1: number, param2: number): void;
declare function writestatchange(project: Project, param1: number, oldStat: string, newStat: string): void;
declare function writecontrolaction(project: Project, param1: number, param2: number): void;
declare function writeruleaction(project: Project, param1: number, action: string): void;
declare function writehydwarn(project: Project, param1: number, param2: number): number;
declare function writehyderr(project: Project, param1: number): void;
declare function writemassbalance(project: Project): void;
declare function writetime(project: Project, timeStr: string): void;
declare function timeStr (string, time: number): string;

// ------- HYDRAUL.C -----------------

declare function openhyd(project: Project): number;
declare function inithyd(project: Project, initFlags: number): void;
declare function runhyd(project: Project, time: number[]): number;
declare function nexthyd(project: Project, time: number[]): number;
declare function closehyd(project: Project): void;
declare function setlinkstatus(project: Project, id: number, status: string, statusType: StatusType, setting: number[]): void;
declare function setlinksetting(project: Project, id: number, setting: number, statusType: StatusType, oldSetting: number[]): void;
declare function tanktimestep(project: Project, timestep: number[]): number;
declare function getenergy(project: Project, id: number, energy: number[], cost: number[]): void;
declare function tankvolume(project: Project, id: number, level: number): number;
declare function tankgrade(project: Project, id: number, volume: number): number;

// ------- HYDCOEFFS.C -----------------

declare function resistcoeff(project: Project, id: number): void;
declare function headlosscoeffs(project: Project): void;
declare function matrixcoeffs(project: Project): void;
declare function emitterheadloss(project: Project, id: number, flow: number[], gradient: number[]): void;
declare function demandheadloss(project: Project, id: number, demand: number, pressure: number, flow: number[], gradient: number[]): void;

// ------- QUALITY.C --------------------

declare function openqual(project: Project): number;
declare function initqual(project: Project): number;
declare function runqual(project: Project, time: number[]): number;
declare function nextqual(project: Project, time: number[]): number;
declare function stepqual(project: Project, time: number[]): number;
declare function closequal(project: Project): number;
declare function avgqual(project: Project, id: number): number;

// ------- OUTPUT.C ---------------------

declare function savenetdata(project: Project): number;
declare function savehyd(project: Project, time: number[]): number;
declare function savehydstep(project: Project, time: number[]): number;
declare function saveenergy(project: Project): number;
declare function readhyd(project: Project, time: number[]): number;
declare function readhydstep(project: Project, time: number[]): number;
declare function saveoutput(project: Project): number;
declare function savefinaloutput(project: Project): number;

// ------- INPFILE.C --------------------

declare function saveinpfile(project: Project, filename: string): number;

export {
    // Types
    Project,
    Network,
    Snode,
    Slink,
    Scurve,
    Parser,
    Report,
    StatusType,
    Spremise,
    Saction,
    Pdemand,
    
    // All functions are declared above and can be imported individually
};