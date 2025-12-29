/*
******************************************************************************
Project:      OWA EPANET
Version:      2.2
Module:       qualreact.ts
Description:  computes water quality reactions within pipes and tanks
Authors:      see AUTHORS
Copyright:    see AUTHORS
License:      see LICENSE
Last Updated: 05/15/2019
******************************************************************************
*/
import {BIG, FieldType, LinkType, LperFT3, MAX, MIN, MixType, Project, Pseg, QualType, SECperDAY, SGN, SQR, Stank, StatusType, TINY} from './types.h/index';
import {addseg, reversesegs} from './qualroute';
// Type definitions for function signatures
type Setreactflag= (pr: Project) => number;
type getucf= (n: number) => number;
type ratecoeffs= (pr: Project) => void;
type reactpipes= (pr: Project, n: number) => void;
type reacttanks= (pr: Project, n: number) => void;
type mixtank= (pr: Project, n: number, m: number, k: number, s: number) => number;
type addseg= (pr: Project, n: number, m: number, k: number) => void;
type reversesegs= (pr: Project, n: number) => void;
type piperate= (pr: Project, n: number) => number;
type pipereact= (pr: Project, n: number, m: number, k: number, s: number) => number;
type tankreact= (pr: Project, n: number, m: number, k: number, s: number) => number;
type bulkrate= (pr: Project, n: number, m: number, k: number) => number;
type wallrate= (pr: Project, n: number, m: number, k: number, s: number) => number;
type tankmix1= (pr: Project, n: number, m: number, k: number,s: number) => void;
type tankmix2= (pr: Project, n: number, m: number, k: number,s: number) => void;
type tankmix3= (pr: Project, n: number, m: number, k: number,s: number) => void;
type tankmix4= (pr: Project, n: number, m: number, k: number,s: number) => void;


const setreactflag: Setreactflag = (pr: Project) => {
    /*
    **-----------------------------------------------------------
    **   Input:   none
    **   Output:  returns 1 for reactive WQ constituent, 0 otherwise
    **   Purpose: checks if reactive chemical being simulated
    **-----------------------------------------------------------
    */
    const net = pr.network;
    let i: number;

    if (pr.quality.Qualflag === QualType.TRACE) return 0;
    else if (pr.quality.Qualflag === QualType.AGE) return 1;
    else {
        for (i = 1; i <= net.Nlinks; i++) {
            if (net.Link[i].Type <= LinkType.PIPE) {
                if (net.Link[i].Kb !== 0.0 || net.Link[i].Kw !== 0.0) return 1;
            }
        }
        for (i = 1; i <= net.Ntanks; i++) {
            if (net.Tank[i].Kb !== 0.0) return 1;
        }
    }
    return 0;
};

const getucf:getucf= (order: number) => {
    /*
    **--------------------------------------------------------------
    **   Input:   order = bulk reaction order
    **   Output:  returns a unit conversion factor
    **   Purpose: converts bulk reaction rates from per Liter to
    **            per FT3 basis
    **--------------------------------------------------------------
    */
    if (order < 0.0) order = 0.0;
    if (order === 1.0) return 1.0;
    else return 1.0 / Math.pow(LperFT3, (order - 1.0));
};

const ratecoeffs: ratecoeffs = (pr: Project) => {
    /*
    **--------------------------------------------------------------
    **   Input:   none
    **   Output:  none
    **   Purpose: determines wall reaction coeff. for each pipe
    **--------------------------------------------------------------
    */
    const net = pr.network;
    const qual = pr.quality;

    let k: number;
    let kw: number;

    for (k = 1; k <= net.Nlinks; k++) {
        kw = net.Link[k].Kw;
        if (kw !== 0.0) kw = piperate(pr, k);
        net.Link[k].Rc = kw;
        qual.PipeRateCoeff[k] = 0.0;
    }
};

export const reactpipes: reactpipes = (pr: Project, dt: number) => {
    /*
    **--------------------------------------------------------------
    **   Input:   dt = time step
    **   Output:  none
    **   Purpose: reacts water within each pipe over a time step.
    **--------------------------------------------------------------
    */
    const net = pr.network;
    const qual = pr.quality;

    let k: number;
    let seg: Pseg | null;
    let cseg: number, rsum: number, vsum: number;

    // Examine each link in network
    for (k = 1; k <= net.Nlinks; k++) {
        // Skip non-pipe links (pumps & valves)
        if (net.Link[k].Type !== LinkType.PIPE) continue;
        rsum = 0.0;
        vsum = 0.0;

        // Examine each segment of the pipe
        seg = qual.FirstSeg[k];
        while (seg !== null) {
            // React segment over time dt
            cseg = seg.c;
            seg.c = pipereact(pr, k, seg.c, seg.v, dt);

            // Update reaction component of mass balance
            qual.MassBalance.reacted += (cseg - seg.c) * seg.v;

            // Accumulate volume-weighted reaction rate
            if (qual.Qualflag ===  QualType.CHEM) {
                rsum += Math.abs(seg.c - cseg) * seg.v;
                vsum += seg.v;
            }
            seg = seg.prev;
        }

        // Normalize volume-weighted reaction rate
        if (vsum > 0.0) qual.PipeRateCoeff[k] = rsum / vsum / dt * SECperDAY;
        else qual.PipeRateCoeff[k] = 0.0;
    }
};

export const reacttanks:reacttanks= (pr: Project, dt: number) => {
    /*
    **--------------------------------------------------------------
    **   Input:   dt = time step
    **   Output:  none
    **   Purpose: reacts water within each tank over a time step.
    **--------------------------------------------------------------
    */
    const net = pr.network;
    const qual = pr.quality;

    let i: number, k: number;
    let c: number;
    let seg: Pseg | null;
    let tank: Stank;

    // Examine each tank in network
    for (i = 1; i <= net.Ntanks; i++) {
        // Skip reservoirs
        tank = net.Tank[i];
        if (tank.A === 0.0) continue;

        // k is segment chain belonging to tank i
        k = net.Nlinks + i;

        // React each volume segment in the chain
        seg = qual.FirstSeg[k];
        while (seg !== null) {
            c = seg.c;
            seg.c = tankreact(pr, seg.c, seg.v, tank.Kb, dt);
            qual.MassBalance.reacted += (c - seg.c) * seg.v;
            seg = seg.prev;
        }
    }
};

const piperate:piperate = (pr: Project, k: number) => {
    /*
    **--------------------------------------------------------------
    **   Input:   k = link index
    **   Output:  returns reaction rate coeff. for 1st-order wall
    **            reactions or mass transfer rate coeff. for 0-order
    **            reactions
    **   Purpose: finds wall reaction rate coeffs.
    **--------------------------------------------------------------
    */
    const net = pr.network;
    const hyd = pr.hydraul;
    const qual = pr.quality;

    let a: number, d: number, u: number, q: number, kf: number, kw: number, y: number, Re: number, Sh: number;

    d = net.Link[k].Diam;   // Pipe diameter, ft

    // Ignore mass transfer if Schmidt No. is 0
    if (qual.Sc === 0.0) {
        if (qual.WallOrder === 0.0) return BIG;
        else return (net.Link[k].Kw * (4.0 / d) / pr.Ucf[FieldType.ELEV]);
    }

    // Compute Reynolds No.
    // Flow rate made consistent with how its saved to hydraulics file
    q = (hyd.LinkStatus[k] <= StatusType.CLOSED) ? 0.0 : hyd.LinkFlow[k];
    a = Math.PI * d * d / 4.0;         // pipe area
    u = Math.abs(q) / a;          // flow velocity
    Re = u * d / hyd.Viscos;      // Reynolds number

    // Compute Sherwood No. for stagnant flow
    // (mass transfer coeff. = Diffus./radius)
    if (Re < 1.0) Sh = 2.0;

    // Compute Sherwood No. for turbulent flow using the Notter-Sleicher formula.
    else if (Re >= 2300.0) Sh = 0.0149 * Math.pow(Re, 0.88) * Math.pow(qual.Sc, 0.333);

    // Compute Sherwood No. for laminar flow using Graetz solution formula.
    else {
        y = d / net.Link[k].Len * Re * qual.Sc;
        Sh = 3.65 + 0.0668 * y / (1.0 + 0.04 * Math.pow(y, 0.667));
    }

    // Compute mass transfer coeff. (in ft/sec)
    kf = Sh * qual.Diffus / d;

    // For zero-order reaction, return mass transfer coeff.
    if (qual.WallOrder === 0.0) return kf;

    // For first-order reaction, return apparent wall coeff.
    kw = net.Link[k].Kw / pr.Ucf[FieldType.ELEV];        // Wall coeff, ft/sec
    kw = (4.0 / d) * kw * kf / (kf + Math.abs(kw));   // Wall coeff, 1/sec
    return kw;
};

const pipereact:pipereact = (pr: Project, k: number, c: number, v: number, dt: number) => {
    /*
    **------------------------------------------------------------
    **   Input:   k = link index
    **            c = current quality in segment
    **            v = segment volume
    **            dt = time step
    **   Output:  returns new WQ value
    **   Purpose: computes new quality in a pipe segment after
    **            reaction occurs
    **------------------------------------------------------------
    */
    const net = pr.network;
    const qual = pr.quality;

    let cnew: number, dc: number, dcbulk: number, dcwall: number, rbulk: number, rwall: number;

    // For water age (hrs), update concentration by timestep
    if (qual.Qualflag === QualType.AGE) {
        dc = dt / 3600.0;
        cnew = c + dc;
        cnew = MAX(0.0, cnew);
        return cnew;
    }

    // Otherwise find bulk & wall reaction rates
    rbulk = bulkrate(pr, c, net.Link[k].Kb, qual.BulkOrder) * qual.Bucf;
    rwall = wallrate(pr, c, net.Link[k].Diam, net.Link[k].Kw, net.Link[k].Rc);

    // Find change in concentration over timestep
    dcbulk = rbulk * dt;
    dcwall = rwall * dt;

    // Update cumulative mass reacted
    if (pr.times.Htime >= pr.times.Rstart) {
        qual.Wbulk += Math.abs(dcbulk) * v;
        qual.Wwall += Math.abs(dcwall) * v;
    }

    // Update concentration
    dc = dcbulk + dcwall;
    cnew = c + dc;
    cnew = MAX(0.0, cnew);
    return cnew;
};

const tankreact:tankreact  = (pr: Project, c: number, v: number, kb: number, dt: number) => {
    /*
    **-------------------------------------------------------
    **   Input:   c = current quality in tank
    **            v = tank volume
    **            kb = reaction coeff.
    **            dt = time step
    **   Output:  returns new WQ value
    **   Purpose: computes new quality in a tank after
    **            reaction occurs
    **-------------------------------------------------------
    */
    const qual = pr.quality;

    let cnew: number, dc: number, rbulk: number;

    // For water age, update concentration by timestep
    if (qual.Qualflag === QualType.AGE) {
        dc = dt / 3600.0;
    }

    // For chemical analysis apply bulk reaction rate
    else {
        // Find bulk reaction rate
        rbulk = bulkrate(pr, c, kb, qual.TankOrder) * qual.Tucf;

        // Find concentration change & update quality
        dc = rbulk * dt;
        if (pr.times.Htime >= pr.times.Rstart) {
            qual.Wtank += Math.abs(dc) * v;
        }
    }
    cnew = c + dc;
    cnew = MAX(0.0, cnew);
    return cnew;
};

const bulkrate: bulkrate = (pr: Project, c: number, kb: number, order: number) => {
    /*
    **-----------------------------------------------------------
    **   Input:   c = current WQ concentration
    **            kb = bulk reaction coeff.
    **            order = bulk reaction order
    **   Output:  returns bulk reaction rate
    **   Purpose: computes bulk reaction rate (mass/volume/time)
    **-----------------------------------------------------------
    */
    const qual = pr.quality;

    let c1: number;

    // Find bulk reaction potential taking into account
    // limiting potential & reaction order.

    // Zero-order kinetics:
    if (order === 0.0) c = 1.0;

    // Michaelis-Menton kinetics:
    else if (order < 0.0) {
        c1 = qual.Climit + SGN(kb) * c;
        if (Math.abs(c1) < TINY) c1 = SGN(c1) * TINY;
        c = c / c1;
    }

    // N-th order kinetics:
    else {
        // Account for limiting potential
        if (qual.Climit === 0.0) c1 = c;
        else c1 = MAX(0.0, SGN(kb) * (qual.Climit - c));

        // Compute concentration potential
        if (order === 1.0) c = c1;
        else if (order === 2.0) c = c1 * c;
        else c = c1 * Math.pow(MAX(0.0, c), order - 1.0);
    }

    // Reaction rate = bulk coeff. * potential
    if (c < 0) c = 0;
    return kb * c;
};

const wallrate:wallrate = (pr: Project, c: number, d: number, kw: number, kf: number) => {
    /*
    **------------------------------------------------------------
    **   Input:   c = current WQ concentration
    **            d = pipe diameter
    **            kw = intrinsic wall reaction coeff.
    **            kf = mass transfer coeff. for 0-order reaction
    **                 (ft/sec) or apparent wall reaction coeff.
    **                 for 1-st order reaction (1/sec)
    **   Output:  returns wall reaction rate in mass/ft3/sec
    **   Purpose: computes wall reaction rate
    **------------------------------------------------------------
    */
    const qual = pr.quality;

    if (kw === 0.0 || d === 0.0) return 0.0;

    if (qual.WallOrder === 0.0) {             // 0-order reaction
        kf = SGN(kw) * c * kf;              // Mass transfer rate (mass/ft2/sec)
        kw = kw * SQR(pr.Ucf[FieldType.ELEV]);       // Reaction rate (mass/ft2/sec)
        if (Math.abs(kf) < Math.abs(kw)) kw = kf;   // Reaction mass transfer limited
        return (kw * 4.0 / d);              // Reaction rate (mass/ft3/sec)
    }
    else return (c * kf);                   // 1st-order reaction
};

export const mixtank: mixtank = (pr: Project, n: number, volin: number, massin: number, volout: number) => {
    /*
    **------------------------------------------------------------
    **   Input:   n      = node index
    **            volin  = inflow volume to tank over time step
    **            massin = mass inflow to tank over time step
    **            volout = outflow volume from tank over time step
    **   Output:  returns new quality for tank
    **   Purpose: mixes inflow with tank's contents to update its quality.
    **------------------------------------------------------------
    */
    const net = pr.network;

    let i: number;
    let vnet: number;
    i = n - net.Njuncs;
    vnet = volin - volout;
    switch (net.Tank[i].MixModel) {
        case  MixType.MIX1: tankmix1(pr, i, volin, massin, vnet); break;
        case  MixType.MIX2: tankmix2(pr, i, volin, massin, vnet); break;
        case  MixType.FIFO: tankmix3(pr, i, volin, massin, vnet); break;
        case  MixType.LIFO: tankmix4(pr, i, volin, massin, vnet); break;
    }
    return net.Tank[i].C;
};
const tankmix1: tankmix1 = (pr: Project, i: number, vin: number, win: number, vnet: number) => {
    /*
    **---------------------------------------------
    **   Input:   i = tank index
    **            vin = inflow volume
    **            win = mass inflow
    **            vnet = inflow - outflow
    **   Output:  none
    **   Purpose: updates quality in a complete mix tank model
    **---------------------------------------------
    */
    const net = pr.network;
    const qual = pr.quality;

    let k: number;
    let vnew: number;
    let seg: Pseg | null;
    const tank = net.Tank[i];

    k = net.Nlinks + i;
    seg = qual.FirstSeg[k];
    if (seg) {
       vnew = seg.v + vin;
       if (vnew > 0.0) seg.c = (seg.c * seg.v + win) / vnew;
       seg.v += vnet;
       seg.v = MAX(0.0, seg.v);
       tank.C = seg.c;
    }
};

const tankmix2: tankmix2 = (pr: Project, i: number, vin: number, win: number, vnet: number) => {
    /*
    **------------------------------------------------
    **   Input:   i = tank index
    **            vin = inflow volume
    **            win = mass inflow
    **            vnet = inflow - outflow
    **   Output:  none
    **   Purpose: updates quality in a 2-compartment tank model
    **------------------------------------------------
    */
    const net = pr.network;
    const qual = pr.quality;

    let k: number;
    let vt: number;          // Transferred volume
    let vmz: number;         // Full mixing zone volume
    let mixzone: Pseg | null;     // Mixing zone segment
    let stagzone: Pseg | null;    // Stagnant zone segment
    const tank = pr.network.Tank[i];

    // Identify segments for each compartment
    k = net.Nlinks + i;
    mixzone = qual.LastSeg[k];
    stagzone = qual.FirstSeg[k];
    if (mixzone === null || stagzone === null) return;

    // Full mixing zone volume
    vmz = tank.V1max;

    // Tank is filling
    vt = 0.0;
    if (vnet > 0.0) {
        vt = MAX(0.0, (mixzone.v + vnet - vmz));
        if (vin > 0.0) {
            mixzone.c = ((mixzone.c) * (mixzone.v) + win) /
                         (mixzone.v + vin);
        }
        if (vt > 0.0) {
            stagzone.c = ((stagzone.c) * (stagzone.v) +
                           (mixzone.c) * vt) / (stagzone.v + vt);
        }
    }

    // Tank is emptying
    else if (vnet < 0.0) {
        if (stagzone.v > 0.0) vt = MIN(stagzone.v, (-vnet));
        if (vin + vt > 0.0) {
            mixzone.c = ((mixzone.c) * (mixzone.v) + win +
                          (stagzone.c) * vt) / (mixzone.v + vin + vt);
        }
    }

    // Update segment volumes
    if (vt > 0.0) {
        mixzone.v = vmz;
        if (vnet > 0.0) stagzone.v += vt;
        else            stagzone.v = MAX(0.0, ((stagzone.v) - vt));
    }
    else {
        mixzone.v += vnet;
        mixzone.v = MAX(0.0, mixzone.v);
    }
    tank.C = mixzone.c;
};

const tankmix3: tankmix3= (pr: Project, i: number, vin: number, win: number, vnet: number) => {
    /*
    **----------------------------------------------------------
    **   Input:   i = tank index
    **            vin = inflow volume
    **            win = mass inflow
    **            vnet = inflow - outflow
    **   Output:  none
    **   Purpose: Updates quality in a First-In-First-Out (FIFO) tank model.
    **----------------------------------------------------------
    */
    const net = pr.network;
    const qual = pr.quality;

    let k: number;
    let vout: number, vseg: number;
    let cin: number, vsum: number, wsum: number;
    let seg: Pseg | null;
    const tank = pr.network.Tank[i];

    k = net.Nlinks + i;
    if (qual.LastSeg[k] === null || qual.FirstSeg[k] === null) return;

    // Add new last segment for flow entering the tank
    if (vin > 0.0) {
        // ... increase segment volume if inflow has same quality as segment
        cin = win / vin;
        seg = qual.LastSeg[k];
        if (seg && Math.abs(seg.c - cin) < qual.Ctol) seg.v += vin;

        // ... otherwise add a new last segment to the tank
        else addseg(pr, k, vin, cin);
    }

    // Withdraw flow from first segment
    vsum = 0.0;
    wsum = 0.0;
    vout = vin - vnet;
    while (vout > 0.0) {
        seg = qual.FirstSeg[k];
        if (seg === null) break;
        vseg = seg.v;            // Flow volume from leading seg
        vseg = MIN(vseg, vout);
        if (seg === qual.LastSeg[k]) vseg = vout;
        vsum += vseg;
        wsum += (seg.c) * vseg;
        vout -= vseg;                       // Remaining flow volume
        if (vout >= 0.0 && vseg >= seg.v) {  // Seg used up
            if (seg.prev) {
                qual.FirstSeg[k] = seg.prev;
                seg.prev = qual.FreeSeg;
                qual.FreeSeg = seg;
            }
        }
        else seg.v -= vseg;      // Remaining volume in segment
    }

    // Use quality withdrawn from 1st segment
    // to represent overall quality of tank
    if (vsum > 0.0) tank.C = wsum / vsum;
    else if (qual.FirstSeg[k] === null) tank.C = 0.0;
    else tank.C = qual.FirstSeg[k].c;
};

const tankmix4:tankmix4 = (pr: Project, i: number, vin: number, win: number, vnet: number) => {
    /*
    **----------------------------------------------------------
    **   Input:   i = tank index
    **            vin = inflow volume
    **            win = mass inflow
    **            vnet = inflow - outflow
    **   Output:  none
    **   Purpose: Updates quality in a Last In-First Out (LIFO) tank model.
    **----------------------------------------------------------
    */
    const net = pr.network;
    const qual = pr.quality;

    let k: number;
    let cin: number, vsum: number, wsum: number, vseg: number;
    let seg: Pseg | null;
    const tank = pr.network.Tank[i];

    k = net.Nlinks + i;
    if (qual.LastSeg[k] === null || qual.FirstSeg[k] === null) return;
    
    // Find inflows & outflows
    if (vin > 0.0) cin = win / vin;
    else cin = 0.0;

    // If tank filling, then create new last seg
    tank.C = qual.LastSeg[k].c;
    seg = qual.LastSeg[k];
    if (vnet > 0.0) {
        // ... inflow quality is same as last segment's quality,
        //     so just add inflow volume to last segment
        if (seg && Math.abs(seg.c - cin) < qual.Ctol) seg.v += vnet;

        // ... otherwise add a new last segment with inflow quality
        else addseg(pr, k, vnet, cin);

        // Update reported tank quality
        tank.C = qual.LastSeg[k].c;
    }

    // If tank emptying then remove last segments until vnet consumed
    else if (vnet < 0.0) {
        vsum = 0.0;
        wsum = 0.0;
        vnet = -vnet;

        // Reverse segment chain so segments are processed from last to first
        reversesegs(pr, k);

        // While there is still volume to remove
        while (vnet > 0.0) {
            // ... start with reversed first segment
            seg = qual.FirstSeg[k];
            if (seg === null) break;

            // ... find volume to remove from it
            vseg = seg.v;
            vseg = MIN(vseg, vnet);
            if (seg === qual.LastSeg[k]) vseg = vnet;

            // ... update total volume & mass removed
            vsum += vseg;
            wsum += (seg.c) * vseg;

            // ... update remaining volume to remove
            vnet -= vseg;

            // ... if no more volume left in current segment
            if (vnet >= 0.0 && vseg >= seg.v) {
                // ... replace current segment with previous one
                if (seg.prev) {
                    qual.FirstSeg[k] = seg.prev;
                    seg.prev = qual.FreeSeg;
                    qual.FreeSeg = seg;
                }
            }

            // ... otherwise reduce volume of current segment
            else seg.v -= vseg;
        }

        // Restore original orientation of segment chain
        reversesegs(pr, k);

        // Reported tank quality is mixture of flow released and any inflow
        tank.C = (wsum + win) / (vsum + vin);
    }
};