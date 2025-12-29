/*
 ******************************************************************************
 Project:      OWA EPANET
 Version:      2.2
 Module:       rules.c
 Description:  implements rule-based controls
 Authors:      see AUTHORS
 Copyright:    see AUTHORS
 License:      see LICENSE
 Last Updated: 05/15/2019
 ******************************************************************************
*/

import { ABS, FALSE, FieldType, Hydraul, LinkType, MAXID, MAXLINE, MAXMSG, MISSING, Network, NodeType, Parser, Project, Rules, Saction, SactionList, SECperDAY, Spremise, Srule, StatusType, Times, TINY, TRUE } from "./types.h";
import {match,findmatch} from './input2';
import { w_ABOVE, w_ACTIVE, w_AND, w_BELOW, w_CLOCKTIME, w_CLOSED, w_DEMAND, w_DRAINTIME, w_ELSE, w_FILLTIME, w_FLOW, w_GRADE, w_HEAD, w_IF, w_IS, w_JUNC, w_LEVEL, w_LINK, w_NODE, w_NOT, w_OPEN, w_OR, w_PIPE, w_POWER, w_PRESSURE, w_PRIORITY, w_PUMP, w_RESERV, w_RULE, w_SETTING, w_STATUS, w_SYSTEM, w_TANK, w_THEN, w_TIME, w_VALVE } from "./Text.h/dictionary";
import { R_ERR201, R_ERR202, R_ERR203, R_ERR204, R_ERR207, R_ERR221 } from "./Text.h/text";
import {findlink,findnode} from './project';
import {getfloat,hour} from './input2';
import { StatusType } from "./Funcs.h";
import {setlinkstatus,setlinksetting} from './hydraul';
import { writeruleaction,writeline } from "./report";
import { t_RULE, t_RULES_SECT } from "./Text.h/phrase";
export function createDefaultSrule(): Srule {
        return {
            
            label: "",// rule label
            priority: 0, // priority level
            Premises:  null,// list of premises
            ThenActions:  null,     // list of THEN actions
            ElseActions:  null,// list of ELSE actions
            
        };
}
export enum Rulewords {
  r_RULE,
  r_IF,
  r_AND,
  r_OR,
  r_THEN,
  r_ELSE,
  r_PRIORITY,
  r_ERROR
};
let Ruleword:(string|null)[] = [w_RULE, w_IF,   w_AND,      w_OR,
                    w_THEN, w_ELSE, w_PRIORITY, null];

export enum Varwords {
  r_DEMAND,
  r_HEAD,
  r_GRADE,
  r_LEVEL,
  r_PRESSURE,
  r_FLOW,
  r_STATUS,
  r_SETTING,
  r_POWER,
  r_TIME,
  r_CLOCKTIME,
  r_FILLTIME,
  r_DRAINTIME
};
let Varword:(string|null)[] = [w_DEMAND,    w_HEAD,     w_GRADE,     w_LEVEL, w_PRESSURE,
                   w_FLOW,      w_STATUS,   w_SETTING,   w_POWER, w_TIME,
                   w_CLOCKTIME, w_FILLTIME, w_DRAINTIME, null];

export enum Objects {
  r_JUNC,
  r_RESERV,
  r_TANK,
  r_PIPE,
  r_PUMP,
  r_VALVE,
  r_NODE,
  r_LINK,
  r_SYSTEM
};
let Object:(string|null)[] = [w_JUNC,  w_RESERV, w_TANK, w_PIPE,   w_PUMP,
                  w_VALVE, w_NODE,   w_LINK, w_SYSTEM, null];

// NOTE: place "<=" & ">=" before "<" & ">" so that findmatch() works correctly.
export enum Operators { EQ, NE, LE, GE, LT, GT, IS, NOT, BELOW, ABOVE };
let Operator:(string|null)[] = ["=",  "<>",  "<=",    ">=",    "<", ">",
                    w_IS, w_NOT, w_BELOW, w_ABOVE, null];

export enum Values { IS_NUMBER, IS_OPEN, IS_CLOSED, IS_ACTIVE };
let Value:(string|null)[] = ["XXXX", w_OPEN, w_CLOSED, w_ACTIVE, null];

// Local functions

type newrule = (project: Project) => void;
type newpremise = (project: Project, arg1: number) => number;
type newaction = (project: Project) => number;
type newpriority = (project: Project) => number;

type evalpremises = (project: Project, arg1: number) => number;
type checkpremise = (project: Project, premise: Spremise) => number;
type checktime = (project: Project, premise: Spremise) => number;
type checkstatus = (project: Project, premise: Spremise) => number;
type checkvalue = (project: Project, premise: Spremise) => number;

type onactionlist = (project: Project, arg1: number, action: Saction) => number;
type updateactionlist = (project: Project, arg1: number, action: Saction) => void;
type takeactions = (project: Project) => number;
type clearactionlist = (rules: Rules) => void;
type clearrule = (project: Project, arg1: number) => void;

type writepremise = (premise: Spremise, file: any, network: Network) => void;
type writeaction = (action: Saction, file: any, network: Network) => void;
type getobjtxt = (arg1: number, arg2: number, arg3: string) => void;
type gettimetxt = (arg1: number, arg2: string) => void;



const initrules=(pr:Project)=>
//--------------------------------------------------------------
//    Initializes rule base.
//--------------------------------------------------------------
{
    pr.rules.RuleState = Rulewords.r_PRIORITY;
    pr.rules.LastPremise = null;
    pr.rules.LastThenAction = null;
    pr.rules.LastElseAction = null;
    pr.rules.ActionList = null;
    pr.network.Rule = null;
}

const addrule=(parser:Parser, tok:string)=>
//--------------------------------------------------------------
//    Updates rule count if RULE keyword found in line of input.
//--------------------------------------------------------------
{
    if (match(tok, w_RULE)) parser.MaxRules++;
}

const deleterule=(pr:Project, index:number)=>
//-----------------------------------------------------------
//    Deletes a specific rule
//-----------------------------------------------------------
{
    const net:Network = pr.network;

    let i:number;
    let lastRule: Srule;

    // Free memory allocated to rule's premises & actions
    clearrule(pr, index);

    // Shift position of higher indexed rules down one
    for (i = index; i <= net.Nrules - 1; i++)
    {
        net.Rule[i] = net.Rule[i + 1];
    }

    // Remove premises & actions from last (inactive) entry in Rule array
    lastRule = net.Rule[net.Nrules];
    lastRule.Premises =null;
    lastRule.ThenActions =null;
    lastRule.ElseActions =null;

    // Reduce active rule count by one
    net.Nrules--;
}

const allocrules=(pr:Project)=>
//--------------------------------------------------------------
//    Allocates memory for rule-based controls.
//--------------------------------------------------------------
{
    const net:Network =pr.network;
    let n = pr.parser.MaxRules + 1;

    net.Rule =Array.from({ length: n }, () => createDefaultSrule());
    if (net.Rule == null) return 101;
    return 0;
}

const freerules=(pr:Project)=>
//--------------------------------------------------------------
//    Frees memory used for rule-based controls.
//--------------------------------------------------------------
{
    let  i:number;

    // Already freed
    if (pr.network.Rule == null)
        return;

    for (i = 1; i <= pr.network.Nrules; i++) clearrule(pr, i);
    //free(pr.network.Rule);
    pr.network.Rule = null;
}

const ruledata=(pr:Project)=>
//--------------------------------------------------------------
//    Parses a line from [RULES] section of input.
//--------------------------------------------------------------
{
    const net = pr.network;
    const parser = pr.parser;
    const rules = pr.rules;

    let key:number;     // Keyword code
    let err:number;
    const Tok = parser.Tok;  // Tokenized line of a rule statement

    // Exit if current rule has an error
    if (rules.RuleState == Rulewords.r_ERROR) return 0;

    // Find the key word that begins the rule statement
    err = 0;
    key = findmatch(Tok[0], Ruleword);
    switch (key)
    {
        case -1:
          err = 201;   // Unrecognized keyword
          break;

        case Rulewords.r_RULE:
          // Missing the rule label
          if (parser.Ntokens != 2)
          {
              err = 201;
              break;
          }
          net.Nrules++;
          newrule(pr);
          rules.RuleState = Rulewords.r_RULE;
          rules.Errcode = 0;
          break;

        case Rulewords.r_IF:
          if (rules.RuleState != Rulewords.r_RULE)
          {
              err = 221;   // Mis-placed IF clause
              break;
          }
          rules.RuleState = Rulewords.r_IF;
          err = newpremise(pr, Rulewords.r_AND);
          break;

        case Rulewords.r_AND:
          if (rules.RuleState == Rulewords.r_IF) err = newpremise(pr, Rulewords.r_AND);
          else if (rules.RuleState == Rulewords.r_THEN || rules.RuleState ==Rulewords.r_ELSE)
          {
              err = newaction(pr);
          }
          else err = 221;
          break;

        case Rulewords.r_OR:
          if (rules.RuleState == Rulewords.r_IF) err = newpremise(pr, Rulewords.r_OR);
          else err = 221;
          break;

        case Rulewords.r_THEN:
          if (rules.RuleState != Rulewords.r_IF)
          {
              err = 221;   // Mis-placed THEN clause
              break;
          }
          rules.RuleState = Rulewords.r_THEN;
          err = newaction(pr);
          break;

        case Rulewords.r_ELSE:
          if (rules.RuleState != Rulewords.r_THEN)
          {
            err = 221;   // Mis-placed ELSE clause
            break;
          }
          rules.RuleState = Rulewords.r_ELSE;
          err = newaction(pr);
          break;

        case Rulewords.r_PRIORITY:
          if (rules.RuleState != Rulewords.r_THEN && rules.RuleState != Rulewords.r_ELSE)
          {
              err = 221;
              break;
          }
          rules.RuleState = Rulewords.r_PRIORITY;
          err = newpriority(pr);
          break;

        default:
          err = 201;
    }

    // Set RuleState to r_ERROR if errors found
    if (err)
    {
        rules.RuleState = Rulewords.r_ERROR;
        rules.Errcode = err;
        err = 200;
    }
    return err;
}

export const ruleerrmsg=(pr:Project)=>
//-----------------------------------------------------------
//    Report a rule parsing error message
//-----------------------------------------------------------
{
    const net:Network=pr.network;
    const parser:Parser = pr.parser;
    const rules :Rules= pr.rules;

    let i:number;
    let label:string;
    let msg:string;
    const Tok = parser.Tok;

    // Get text of error message
    switch (rules.Errcode)
    {
    case 201: msg= R_ERR201; break;
    case 202: msg= R_ERR202; break;
    case 203: msg= R_ERR203; break;
    case 204: msg= R_ERR204; break;
    case 207: msg= R_ERR207; break;
    case 221: msg= R_ERR221; break;
    default: return;
    }

    // Get label of rule being parsed
    if (net.Nrules > 0) {
        label = t_RULE + " " + net.Rule[net.Nrules].label;
    } 
    else {
        label = t_RULES_SECT;
    }

    // Write rule label and error message to status report
    pr.Msg = msg + label + ":";

    writeline(pr, pr.Msg);

    // Write text of rule clause being parsed to status report
    msg=Tok[0];
    for (i = 1; i < parser.Ntokens; i++)
    {
        msg+= " "+Tok[i];
        
    }
    writeline(pr, msg);
}

const adjustrules=(pr:Project, objtype:number,  index:number)=>
//-----------------------------------------------------------
//    Adjusts rules when a specific node or link is deleted.
//-----------------------------------------------------------
{
    const net:Network = pr.network;

    let i:number;
    let deletee:number;
    let p:Spremise|null;
    let a:Saction|null,;

    // Delete rules that refer to objtype and index
    for (i = net.Nrules; i >= 1; i--)
    {
        deletee = 0;
        p = net.Rule[i].Premises;
        while (p != null && !deletee)
        {
            if (objtype == p.object && p.index == index) deletee = 1;
            p = p.next;
        }
        if (objtype == Objects.r_LINK)
        {
            a = net.Rule[i].ThenActions;
            while (a != null && !deletee)
            {
                if (a.link == index) deletee = 1;
                a = a.next;
            }
            a = net.Rule[i].ElseActions;
            while (a != null && !deletee)
            {
                if (a.link == index) deletee = 1;
                a = a.next;
            }
        }
        if (deletee) deleterule(pr, i);
    }

    // Adjust all higher object indices to reflect deletion of object index
    for (i = 1; i <= net.Nrules; i++)
    {
        p = net.Rule[i].Premises;
        while (p != null)
        {
            if (objtype == p.object && p.index > index) p.index--;
            p = p.next;
        }
        if (objtype == Objects.r_LINK)
        {
            a = net.Rule[i].ThenActions;
            while (a != null)
            {
                if (a.link > index) a.link--;
                a = a.next;
            }
            a = net.Rule[i].ElseActions;
            while (a != null)
            {
                if (a.link > index) a.link--;
                a = a.next;
            }
        }
    }
}

const adjusttankrules=(pr:Project)=>
//-----------------------------------------------------------
//    Adjusts tank indices in rule premises.
//-----------------------------------------------------------
{
    const net:Network =pr.network;

    let i:number;
    let njuncs:number;
    let p:Spremise|null;

    njuncs = net.Njuncs;
    for (i = 1; i <= net.Nrules; i++)
    {
        p = net.Rule[i].Premises;
        while (p != null)
        {
            if (p.object ==  Objects.r_NODE && p.index > njuncs) p.index++;
            p = p.next;
        }
    }
}

const getpremise=(premises:Spremise, i:number)=>
//----------------------------------------------------------
//    Return the i-th premise in a rule
//----------------------------------------------------------
{
    let count = 0;
    let p:Spremise|null;

    p = premises;
    while (p != null)
    {
        count++;
        if (count == i) break;
        p = p.next;
    }
    return p;
}

const getaction=(actions:Saction, i:number)=>
//----------------------------------------------------------
//    Return the i-th action from a rule's action list
//----------------------------------------------------------
{
    let count = 0;
    let a:Saction|null;

    a = actions;
    while (a != null)
    {
        count++;
        if (count == i) break;
        a = a.next;
    }
    return a;
}

const writerule=(pr:Project, FILE *f, ruleIndex:number)=>
//-----------------------------------------------------------------------------
//  Write a rule to an INP file.
//-----------------------------------------------------------------------------
{
    const net = pr.network;

    const rule:Srule = net.Rule[ruleIndex];
    let p:Spremise|null;
    let a:Saction|null;

    // Write each premise clause to the file
    p = rule.Premises;
    fprintf(f, "\nIF   ");
    while (p != null)
    {
        writepremise(p, f, net);
        p = p.next;
        if (p) fprintf(f, "\n%-5s", Ruleword[p.logop]);
    }

    // Write each THEN action clause to the file
    a = rule.ThenActions;
    if (a) fprintf(f, "\nTHEN ");
    while (a != null)
    {
        writeaction(a, f, net);
        a = a.next;
        if (a) fprintf(f, "\nAND  ");
    }

    // Write each ELSE action clause to the file
    a = rule.ElseActions;
    if (a) fprintf(f, "\nELSE ");
    while (a != null)
    {
        writeaction(a, f, net);
        a = a.next;
        if (a) fprintf(f, "\nAND  ");
    }

    // Write the rule's priority to the file
    if (rule.priority > 0) fprintf(f, "\nPRIORITY %f", rule.priority);
    return 0;
}

export const checkrules=(pr:Project, dt:number)=>
//-----------------------------------------------------
//    Checks which rules should fire at current time.
//-----------------------------------------------------
{
    const net :Network= pr.network;
    const time:Times = pr.times;
    const rules:Rules = pr.rules;

    let i:number;
    let actionCount = 0;    // Number of actions actually taken

                            // Start of rule evaluation time interval
    rules.Time1 = time.Htime - dt + 1;
    
    // Iterate through each rule
    rules.ActionList = null;
    for (i = 1; i <= net.Nrules; i++)
    {
        // If premises true, add THEN clauses to action list
        if (evalpremises(pr, i) == 1)
        {
            updateactionlist(pr, i, net.Rule[i].ThenActions);
        }

        // If premises false, add ELSE actions to list
        else
        {
            if (net.Rule[i].ElseActions != null)
            {
                updateactionlist(pr, i, net.Rule[i].ElseActions);
            }
        }
    }

    // Execute actions then clear action list
    if (rules.ActionList != null) actionCount = takeactions(pr);
    clearactionlist(rules);
    return actionCount;
}

const newrule=(pr:Project)=>
//----------------------------------------------------------
//    Adds a new rule to the project
//----------------------------------------------------------
{
    const net:Network = pr.network;

    const Tok:string[] = pr.parser.Tok;
    const rule = net.Rule[net.Nrules];

    rule.label = Tok[1].substring(0, MAXID);
    rule.Premises = null;
    rule.ThenActions = null;
    rule.ElseActions = null;
    rule.priority = 0.0;
    pr.rules.LastPremise = null;
    pr.rules.LastThenAction = null;
    pr.rules.LastElseAction = null;
}

const newpremise=(pr:Project,logop:number)=>
//--------------------------------------------------------------------
//   Adds new premise to current rule.
//   Formats are:
//     IF/AND/OR <object> <id> <variable> <operator> <value>
//     IF/AND/OR  SYSTEM <variable> <operator> <value> (units)
//---------------------------------------------------------------------
{
    const net: Network= pr.network;
    const parser:Parser = pr.parser;
    const rules:Rules = pr.rules;

    let i:number;
    let j:number; 
    let k:number;
    let m:number;
    let r:number;
    let s:number;
    let v:number;
    let x:number;
    const Tok = parser.Tok;
    let p:Spremise;

    // Check for correct number of tokens
    if (parser.Ntokens != 5 && parser.Ntokens != 6) return 201;

    // Find network object & id if present
    i = findmatch(Tok[1], Object);
    if (i == Objects.r_SYSTEM)
    {
        j = 0;
        v = findmatch(Tok[2], Varword);
        if (v != Varwords.r_DEMAND && v != Varwords.r_TIME && v != Varwords.r_CLOCKTIME) return 201;
    }
    else
    {
        v = findmatch(Tok[3], Varword);
        if (v < 0) return (201);
        switch (i)
        {
          case Objects.r_NODE:
          case Objects.r_JUNC:
          case Objects.r_RESERV:
          case Objects.r_TANK:
            k =  Objects.r_NODE;
            break;
          case  Objects.r_LINK:
          case  Objects.r_PIPE:
          case  Objects.r_PUMP:
          case  Objects.r_VALVE:
            k =  Objects.r_LINK;
            break;
          default:
            return 201;
        }
        i = k;
        if (i ==  Objects.r_NODE)
        {
            j = findnode(net, Tok[2]);
            if (j == 0) return 203;
            switch (v)
            {
              case  Varwords.r_DEMAND:
              case Varwords.r_HEAD:
              case Varwords.r_GRADE:
              case Varwords.r_LEVEL:
              case Varwords.r_PRESSURE:
                break;
              case Varwords.r_FILLTIME:
              case Varwords.r_DRAINTIME:
                if (j <= net.Njuncs) return 201;
                 break;
              default:
                return 201;
            }
        }
        else
        {
            j = findlink(net, Tok[2]);
            if (j == 0) return 204;
            switch (v)
            {
              case Varwords.r_FLOW:
              case Varwords.r_STATUS:
              case Varwords.r_SETTING:
                break;
              default:
                return 201;
            }
        }
    }

    // Parse relational operator (r) and check for synonyms
    if (i == Objects.r_SYSTEM) m = 3;
    else m = 4;
    k = findmatch(Tok[m], Operator);
    if (k < 0) return 201;
    switch (k)
    {
      case Operators.IS:
        r = Operators.EQ;
        break;
      case Operators.NOT:
        r = Operators.NE;
        break;
      case Operators.BELOW:
        r = Operators.LT;
        break;
      case Operators.ABOVE:
        r = Operators.GT;
        break;
      default:
        r = k;
    }

    // Parse for status (s) or numerical value (x)
    s = 0;
    x = MISSING;
    if (v == Varwords.r_TIME || v == Varwords.r_CLOCKTIME)
    {
        if (parser.Ntokens == 6) x = hour(Tok[4], Tok[5]) * 3600.;
        else                      x = hour(Tok[4], "") * 3600.;
        if (x < 0.0) return 202;
    }
    else if ((k = findmatch(Tok[parser.Ntokens - 1], Value)) > Values.IS_NUMBER) s = k;
    else
    {
        if (!getfloat(Tok[parser.Ntokens - 1], &x))
        return (202);
        if (v == Varwords.r_FILLTIME || v == Varwords.r_DRAINTIME) x = x * 3600.0;
    }

    // Create new premise structure
    p={

        object : i,
        index : j,
        variable : v,
        relop : r,
        logop : logop,
        status : s,
        value : x,
        next:null
    }
    
    // Add premise to current rule's premise list
    
    if (rulesparser.LastPremise == null) netparser.Rule[netparser.Nrules].Premises = p;
    else rulesparser.LastPremiseparser.next = p;
    rulesparser.LastPremise = p;
    return 0;
}

const newaction=(pr:Project)=>
//----------------------------------------------------------
//   Adds new action to current rule.
//   Format is:
//      THEN/ELSE/AND LINK <id> <variable> IS <value>
//----------------------------------------------------------
{
    const net:Network = pr.network;
    const parser = pr.parser;
    const rules = pr.rules;

    let j: number;
    let k: number;
    let s: number;
    let x: number;
    let a:Saction;
    const Tok:string[] = parser.Tok;

    // Check for correct number of tokens
    if (parser.Ntokens != 6) return 201;

    // Check that link exists
    j = findlink(net, Tok[2]);
    if (j == 0) return 204;

    // Cannot control a CV
    if (net.Link[j].Type == LinkType.CVPIPE) return 207;

    // Find value for status or setting
    s = -1;
    x = MISSING;
    if ((k = findmatch(Tok[5], Value)) > Values.IS_NUMBER) s = k;
    else
    {
        if (!getfloat(Tok[5], &x)) return 202;
        if (x < 0.0) return 202;
    }

    // Cannot change setting for a GPV
    if (x != MISSING && net.Link[j].Type == LinkType.GPV) return 202;

    // Set status for pipe in case setting was specified
    if (x != MISSING && net.Link[j].Type == LinkType.PIPE)
    {
        if (x == 0.0) s = Values.IS_CLOSED;
        else          s = Values.IS_OPEN;
        x = MISSING;
    }

    // Create a new action structure
    a= {
        link: 0,
        status: 0,
        setting: 0,
        next: null
    };

    if (a == null) return 101;
    a.link = j;
    a.status = s;
    a.setting = x;

    // Add action to current rule's action list
    if (rules.RuleState == Rulewords.r_THEN)
    {
        a.next = null;
        if (rules.LastThenAction == null)
        {
            net.Rule[net.Nrules].ThenActions = a;
        }
        else rules.LastThenAction.next = a;
        rules.LastThenAction = a;
    }
    else
    {
        a.next = null;
        if (rules.LastElseAction == null)
        {
            net.Rule[net.Nrules].ElseActions = a;
        }
        else rules.LastElseAction.next = a;
        rules.LastElseAction = a;
    }
    return 0;
}

const newpriority=(pr:Project)=>
//---------------------------------------------------
//    Adds priority rating to current rule
//---------------------------------------------------
{
    const net:Network = pr.network;

    let x:number;
    const Tok = pr.parser.Tok;

    if (!getfloat(Tok[1], &x)) return 202;
    net.Rule[net.Nrules].priority = x;
    return 0;
}

const evalpremises=(pr:Project, i:number)=>
//----------------------------------------------------------
//    Checks if premises to rule i are true
//----------------------------------------------------------
{
    const net:Network = pr.network;

    let result:number;
    let p:Spremise|null;

    result = TRUE;
    p = net.Rule[i].Premises;
    while (p != null)
    {
        if (p.logop == Rulewords.r_OR)
        {
            if (result == FALSE) result = checkpremise(pr, p);
        }
        else
        {
            if (result == FALSE) return (FALSE);
            result = checkpremise(pr, p);
        }
        p = p.next;
    }
    return result;
}

const checkpremise=(pr:Project, p:Spremise)=>
//----------------------------------------------------------
//    Checks if a particular premise is true
//----------------------------------------------------------
{
    if (p.variable == Varwords.r_TIME ||
        p.variable == Varwords.r_CLOCKTIME) return (checktime(pr,p));
    else if (p.status > Values.IS_NUMBER) return (checkstatus(pr,p));
    else return (checkvalue(pr,p));
}

const checktime=(pr:Project, p:Spremise)=>
//------------------------------------------------------------
//    Checks if condition on system time holds
//------------------------------------------------------------
{
    const time :Times= pr.times;
    const rules:Rules = pr.rules;

    let flag:number;
    let t1: number;
    let t2: number;
    let x: number;

    // Get start and end of rule evaluation time interval
    if (p.variable == Varwords.r_TIME)
    {
        t1 = rules.Time1;
        t2 = time.Htime;
    }
    else if (p.variable == Varwords.r_CLOCKTIME)
    {
        t1 = (rules.Time1 + time.Tstart) % SECperDAY;
        t2 = (time.Htime + time.Tstart) % SECperDAY;
    }
    else return (0);

    // Test premise's time
    x = p.value;
    switch (p.relop)
    {
      // For inequality, test against current time
      case Operators.LT:
        if (t2 >= x) return (0);
        break;
      case Operators.LE:
        if (t2 > x) return (0);
        break;
      case Operators.GT:
        if (t2 <= x) return (0);
        break;
      case Operators.GE:
        if (t2 < x) return (0);
      break;

      // For equality, test if within interval
      case Operators.EQ:
      case Operators.NE:
        flag = FALSE;
        if (t2 < t1) // E.g., 11:00 am to 1:00 am
        {
            if (x >= t1 || x <= t2)
            flag = TRUE;
        }
        else
        {
            if (x >= t1 && x <= t2)
            flag = TRUE;
        }
        if (p.relop == Operators.EQ && flag == FALSE) return (0);
        if (p.relop == Operators.NE && flag == TRUE)  return (0);
        break;
    }

    // If we get to here then premise was satisfied
    return 1;
}

const checkstatus=(pr:Project, p:Spremise)=>
//------------------------------------------------------------
//    Checks if condition on link status holds
//------------------------------------------------------------
{
    const hyd:Hydraul = pr.hydraul;

    
    let j:number;
    let i:StatusType;
    switch (p.status)
    {
      case Values.IS_OPEN:
      case Values.IS_CLOSED:
      case Values.IS_ACTIVE:
        i = hyd.LinkStatus[p.index];
        if      (i <= StatusType.CLOSED) j = Values.IS_CLOSED;
        else if (i == StatusType.ACTIVE) j = Values.IS_ACTIVE;
        else                  j = Values.IS_OPEN;
        if (j == p.status && p.relop == Operators.EQ) return 1;
        if (j != p.status && p.relop == Operators.NE) return 1;
    }
    return 0;
}

const checkvalue=(pr:Project, p:Spremise)=>
//----------------------------------------------------------
//    Checks if numerical condition on a variable is true.
//    Uses tolerance of 0.001 when testing conditions.
//----------------------------------------------------------
{
    const net:Network = pr.network;
    const hyd = pr.hydraul;

    let i: number;
    let j: number;
    let v: number;

    let x: number;           // A variable's value
    let tol: number = 1e-3;  // Equality tolerance

    let Njuncs: number = net.Njuncs;
    let Ucf = pr.Ucf;
    let NodeDemand = hyd.NodeDemand;
    let LinkFlow = hyd.LinkFlow;
    let LinkSetting = hyd.LinkSetting;
    let Node = net.Node;
    let Link = net.Link;
    let Tank = net.Tank;

    // Find the value being checked
    i = p.index;
    v = p.variable;
    switch (v)
    {
      case Varwords.r_DEMAND:
        if (p.object == Objects.r_SYSTEM) x = hyd.Dsystem * Ucf[FieldType.DEMAND];
        else                       x = NodeDemand[i] * Ucf[FieldType.DEMAND];
        break;

      case Varwords.r_HEAD:
      case Varwords.r_GRADE:
        x = hyd.NodeHead[i] * Ucf[FieldType.HEAD];
        break;

      case Varwords.r_PRESSURE:
        x = (hyd.NodeHead[i] - Node[i].El) * Ucf[FieldType.PRESSURE];
        break;

      case Varwords.r_LEVEL:
        x = (hyd.NodeHead[i] - Node[i].El) * Ucf[FieldType.HEAD];
        break;

      case Varwords.r_FLOW:
        x = ABS(LinkFlow[i]) * Ucf[FieldType.FLOW];
        break;

      case Varwords.r_SETTING:
        if (LinkSetting[i] == MISSING) return 0;
        x = LinkSetting[i];
        switch (Link[i].Type)
        {
          case LinkType.PRV:
          case LinkType.PSV:
          case LinkType.PBV:
            x = x * Ucf[FieldType.PRESSURE];
            break;
          case LinkType.FCV:
            x = x * Ucf[FieldType.FLOW];
            break;
          default:
            break;
        }
        break;

      case Varwords.r_FILLTIME:
        if (i <= Njuncs) return 0;
        j = i - Njuncs;
        if (Tank[j].A == 0.0) return 0;
        if (NodeDemand[i] <= TINY) return 0;
        x = (Tank[j].Vmax - Tank[j].V) / NodeDemand[i];
        break;

      case Varwords.r_DRAINTIME:
        if (i <= Njuncs) return 0;
        j = i - Njuncs;
        if (Tank[j].A == 0.0) return 0;
        if (NodeDemand[i] >= -TINY) return 0;
        x = (Tank[j].Vmin - Tank[j].V) / NodeDemand[i];
        break;

      default:
        return 0;
    }

    // Compare value x against the premise
    switch (p.relop)
    {
      case Operators.EQ: if (ABS(x - p.value) > tol) return 0; break;
      case Operators.NE: if (ABS(x - p.value) < tol) return 0; break;
      case Operators.LT: if (x > p.value + tol) return 0;      break;
      case Operators.LE: if (x > p.value - tol) return 0;      break;
      case Operators.GT: if (x < p.value - tol) return 0;      break;
      case Operators.GE: if (x < p.value + tol) return 0;      break;
    }
    return 1;
}

const updateactionlist=(pr:Project,  i:number, actions:Saction)=>
//---------------------------------------------------
//    Adds rule's actions to action list
//--------------------------------------------------
{
    let rules:Rules = pr.rules;

    let actionItem:SactionList;
    let a:Saction|null;

    // Iterate through each action of Rule i
    a = actions;
    while (a != null)
    {
        // Add action to list if its link not already on it
        if (!onactionlist(pr, i, a))
        {
            actionItem ={
                action :a,
                ruleIndex :i,
                next : rules.ActionList,
            };
          
        rules.ActionList = actionItem;
            
        }
        a = a.next;
    }
}

const onactionlist=(pr:Project,  i:number, a:Saction)=>
//-----------------------------------------------------------------------------
//  Checks if action a from rule i can be added to the action list
//-----------------------------------------------------------------------------
{
    const net = pr.network;

    let link:number;
    let i1:number;
    let actionItem:SactionList|null;
    let a1:Saction|null;

    // Search action list for link included in action a
    link = a.link;
    actionItem = pr.rules.ActionList;
    while (actionItem != null)
    {
        a1 = actionItem.action;
        i1 = actionItem.ruleIndex;

        // Link appears in list
        if (a1 !=null){
            if (link == a1.link)
            {
                // Replace its action with 'a' if rule i has higher priority
                if (net.Rule[i].priority > net.Rule[i1].priority)
                {
                    actionItem.action = a;
                    actionItem.ruleIndex = i;
                }

                // Return indicating that 'a' should not be added to action list
                return 1;
            }
        }
        actionItem = actionItem.next;
    }

    // Return indicating that it's ok to add 'a' to the action list
    return 0;
}

const takeactions=(pr:Project)=>
//-----------------------------------------------------------
//    Implements actions on action list
//-----------------------------------------------------------
{
    const net = pr.network;
    const hyd = pr.hydraul;
    const rpt = pr.report;
    const rules = pr.rules;

    let flag=0;
    let k: number;
    let s: number;
    let n: number;
    let tol: number = 1e-3;
    let v: number;
    let x: number;

    let a:Saction|null;
    let actionItem:SactionList|null;

    n = 0;
    actionItem = rules.ActionList;
    while (actionItem != null)
    {
        flag = 0;
        a = actionItem.action;
        if (a!=null){
            k = a.link;
            s = hyd.LinkStatus[k];
            v = hyd.LinkSetting[k];
            x = a.setting;

            // Switch link from closed to open
            if (a.status == Values.IS_OPEN && s <= StatusType.CLOSED)
            {
                setlinkstatus(pr, k, 1, hyd.LinkStatus[k], hyd.LinkSetting[k]);
                flag = TRUE;
            }

            // Switch link from not closed to closed
            else if (a.status == Values.IS_CLOSED && s > StatusType.CLOSED)
            {
                setlinkstatus(pr, k, 0, hyd.LinkStatus[k], hyd.LinkSetting[k]);
                flag = 1;
            }

        
            // Change link's setting
            else if (x != MISSING)
            {
                switch (net.Link[k].Type)
                {
                case LinkType.PRV:
                case LinkType.PSV:
                case LinkType.PBV:
                    x = x / pr.Ucf[FieldType.PRESSURE];
                    break;
                case LinkType.FCV:
                    x = x / pr.Ucf[FieldType.FLOW];
                    break;
                default:
                    break;
                }
                if (ABS(x - v) > tol)
                {
                    setlinksetting(pr, k, x, hyd.LinkStatus[k],
                                hyd.LinkSetting[k]);
                    flag = TRUE;
                }
            }

            // Report rule action
            if (flag == TRUE)
            {
                n++;
                if (rpt.Statflag)
                {
                    writeruleaction(pr, k, net.Rule[actionItem.ruleIndex].label);
                }
            }

            // Move to next action on list
            actionItem = actionItem.next;
        }
    }
    return n;
}

const clearactionlist=(rules:Rules)=>
//----------------------------------------------------------
//    Clears memory used for action list
//----------------------------------------------------------
{
    let nextItem:SactionList|null;
    let actionItem:SactionList|null;
    actionItem = rules.ActionList;
    while (actionItem != null)
    {
        nextItem = actionItem.next;
        //free(actionItem);
        actionItem = nextItem;
    }
}

const clearrule=(pr:Project,i:number)=>
//-----------------------------------------------------------
//  Clears memory used by a rule for premises & actions
//-----------------------------------------------------------
{
    const net =pr.network;

    let p:Spremise|null;
    let pnext:Spremise|null;
    let a:Saction|null;
    let anext:Saction|null;

    p = net.Rule[i].Premises;
    while (p != null)
    {
        pnext = p.next;
        //free(p);
        p = pnext;
    }
    a = net.Rule[i].ThenActions;
    while (a != null)
    {
        anext = a.next;
        //free(a);
        a = anext;
    }
    a = net.Rule[i].ElseActions;
    while (a != null)
    {
        anext = a.next;
        //free(a);
        a = anext;
    }
}


const writepremise=(p:Spremise, f:any,net:Network)=>
//-----------------------------------------------------------------------------
//  Write a rule's premise clause to an INP file.
//-----------------------------------------------------------------------------
{
    let s_obj={objtxt:""};
    let s_id:string;
    let s_value={timetxt:""};
    let subtype:number;

    // Get the type name & ID of object referred to in the premise
    if (p.object == Objects.r_NODE)
    {
        subtype = net.Node[p.index].Type;
        getobjtxt(Objects.r_NODE, subtype, s_obj);
        s_id= net.Node[p.index].ID;
    }
    else if (p.object == Objects.r_LINK)
    {
        subtype = net.Link[p.index].Type;
        getobjtxt(Objects.r_LINK, subtype, s_obj);
        s_id=net.Link[p.index].ID;
    }
    else
    {
       s_obj.objtxt= "SYSTEM";
        s_id= "";
    }

    // If premise has no value field, use its status field as a value
    if (p.value == MISSING) s_value.timetxt=Value[p.status];

    // Otherwise get text of premise's value field
    else
    {
        // For time values convert from seconds to hr:min:sec
        switch (p.variable)
        {
        case Varwords.r_CLOCKTIME:
        case Varwords.r_DRAINTIME:
        case Varwords.r_FILLTIME:
        case Varwords.r_TIME:
            gettimetxt(p.value, s_value);
            break;
        default: s_value.timetxt = p.value.toFixed(4);
        }
    }

    // Write the premise clause to the file
    fprintf(f, "%s %s %s %s %s", s_obj, s_id, Varword[p.variable],
            Operator[p.relop], s_value);
}

const writeaction=(a:Saction, f:any, net:Network)=>
//-----------------------------------------------------------------------------
//  Write a rule's action clause to an INP file.
//-----------------------------------------------------------------------------
{
    
    let subtype:number;
    let s_id: string;
    let s_obj= {objtxt:""};
    let s_var: string;
    let s_value: string|null;

    subtype = net.Link[a.link].Type;
    getobjtxt(Objects.r_LINK, subtype, s_obj);
    s_id=net.Link[a.link].ID;
    if (a.setting == MISSING)
    {
        s_var= "STATUS";
        s_value= Value[a.status];
    }
    else
    {
        s_var="SETTING";
        s_value=a.setting.toFixed(4);  
    }
    fprintf(f, "%s %s %s = %s", s_obj, s_id, s_var, s_value);
}

const getobjtxt=(objtype:number, subtype:number, objtxtt:{objtxt:string})=>
//-----------------------------------------------------------------------------
//  Retrieve the text label for a specific type of object.
//-----------------------------------------------------------------------------
{
    if (objtype == Objects.r_NODE)
    {
        switch (subtype)
        {
            case  NodeType.JUNCTION:  objtxtt.objtxt= "JUNCTION"; break;
            case NodeType.RESERVOIR: objtxtt.objtxt="RESERVOIR"; break;
            case NodeType.TANK:      objtxtt.objtxt= "TANK"; break;
            default:        objtxtt.objtxt= "NODE";
        }
    }
    else if (objtype == Objects.r_LINK)
    {
        switch (subtype)
        {
        case LinkType.CVPIPE:
        case LinkType.PIPE:  objtxtt.objtxt= "PIPE"; break;
        case LinkType.PUMP:  objtxtt.objtxt= "PUMP"; break;
        default:    objtxtt.objtxt= "VALVE";
        }
    }
    else objtxtt.objtxt="SYSTEM";
}

const gettimetxt=(secs:number, timetxtt:{timetxt:string})=>
//-----------------------------------------------------------------------------
//  Convert number of seconds to a text string in hrs:min:sec format.
//-----------------------------------------------------------------------------
{
    let hours = 0;
    let minutes = 0;
    let seconds = 0;
    hours =Math.trunc(secs) / 3600;
    if (hours > 24 * 7) timetxtt.timetxt=(secs / 3600.0).toFixed(4);
    else
    {
        minutes = Math.trunc((secs - 3600 * hours) / 60);
        seconds = Math.trunc(secs - 3600 * hours - minutes * 60);
        timetxtt.timetxt =`${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
    }
}
