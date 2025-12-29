import {Project,StatusType, Slink, MISSING, FULL, ABS, PumpType, BIG,SQR,Stank} from './types.h/index';
import {findpump} from './project';
import {writestatchange} from './report';
type ValveStatus = (pr: Project) => number;
type LinkStatus = (pr: Project) => number;

// Types pour les fonctions locales
type CvStatus = (pr: Project, s: StatusType, dh: number, q: number) => StatusType;
type PumpStatus = (pr: Project, k: number, dh: number) => StatusType;
type PrvStatus = (pr: Project, k: number, s: StatusType, hset: number, h1: number, h2: number) => StatusType;
type PsvStatus = (pr: Project, k: number, s: StatusType, hset: number, h1: number, h2: number) => StatusType;
type FcvStatus = (pr: Project, k: number, s: StatusType, h1: number, h2: number) => StatusType;
type TankStatus = (pr: Project, k: number, n1: number, n2: number) => void;




const valvestatus = (pr: Project): number => {
    const net = pr.network;
    const hyd = pr.hydraul;
    const rpt = pr.report;

    let change = 0;   // Flag to track if any valve status has changed during this iteration.
    let i: number, k: number;             // Loop counters for valve and link indexes.
    let n1: number, n2: number;           // Indexes for the start and end nodes of a link.
    let hset: number;             // The head setting for the valve.
    let status: StatusType;       // The current status of the valve.
    let link: Slink;              // Reference to the current link object.

    // Iterate through each valve in the network.
    for (i = 1; i <= net.Nvalves; i++) {
        // Get the link index associated with the current valve.
        k = net.Valve[i].Link;
        // Get the link object itself.
        link = net.Link[k];

        // Skip valves whose status is explicitly fixed (e.g., always open or always closed).
        if (hyd.LinkSetting[k] === MISSING) continue;

        // Retrieve the start and end nodes of the link and its current status.
        n1 = link.N1;
        n2 = link.N2;
        status = hyd.LinkStatus[k];

        // Determine the new status of the valve based on its type.
        switch (link.Type) {
            case 0: // Assuming PRV (Pressure Reducing Valve) is represented by type 0.
                // Calculate the head setting for the PRV.
                hset = net.Node[n2].El + hyd.LinkSetting[k];
                // Update the link status using the prvstatus function.
                hyd.LinkStatus[k] = prvstatus(pr, k, status, hset,
                    hyd.NodeHead[n1], hyd.NodeHead[n2]);
                break;
            case 1: // Assuming PSV (Pressure Sustaining Valve) is represented by type 1.
                // Calculate the head setting for the PSV.
                hset = net.Node[n1].El + hyd.LinkSetting[k];
                // Update the link status using the psvstatus function.
                hyd.LinkStatus[k] = psvstatus(pr, k, status, hset,
                    hyd.NodeHead[n1], hyd.NodeHead[n2]);
                break;
            default:
                // If the link type is not a PRV or PSV, continue to the next valve.
                continue;
        }

        // Check if the valve's status has changed.
        if (status !== hyd.LinkStatus[k]) {
            // If full reporting is enabled, log the status change.
            if (rpt.Statflag === FULL) {
                writestatchange(pr, k, status, hyd.LinkStatus[k]);
            }
            // Set the change flag to TRUE.
            change = 1;
        }
    }
    return change; // Return whether any status change occurred.
};

/**
 * @function linkstatus
 * @description Determines and updates the status for various link types including pumps, check valves (CVs),
 *              flow control valves (FCVs), and pipes connected to tanks. It iterates through all links
 *              and applies status changes based on hydraulic conditions.
 * @param pr The Project object containing network and hydraulic data.
 * @returns 1 if any link changes status, 0 otherwise.
 */
const linkstatus = (pr: Project): number => {
    const net = pr.network;
    const hyd = pr.hydraul;
    const rpt = pr.report;

    let change = 0;             // Flag to track if any link status has changed.
    let k: number;                          // Link index.
    let n1: number;                         // Start node index.
    let n2: number;                         // End node index.
    let dh: number;                      // Head difference across the link.
    let status: StatusType;             // Current status of the link.
    let link: Slink;                    // Reference to the current link object.

    // Iterate through each link in the network.
    for (k = 1; k <= net.Nlinks; k++) {
        link = net.Link[k];
        n1 = link.N1;
        n2 = link.N2;
        dh = hyd.NodeHead[n1] - hyd.NodeHead[n2]; // Calculate head difference.

        // Re-open links that were temporarily closed due to hydraulic conditions.
        status = hyd.LinkStatus[k];
        if (status === StatusType.XHEAD || status === StatusType.TEMPCLOSED) {
            hyd.LinkStatus[k] =  StatusType.OPEN;
        }

        // Check and update status for Check Valves (CVPIPE).
        if (link.Type === 2) { // Assuming CVPIPE is 2.
            hyd.LinkStatus[k] = cvstatus(pr, hyd.LinkStatus[k], dh,
                hyd.LinkFlow[k]);
        }
        // Check and update status for Pumps.
        if (link.Type === 3 && hyd.LinkStatus[k] >=  StatusType.OPEN && // Assuming PUMP is 3.
            hyd.LinkSetting[k] > 0.0) {
            hyd.LinkStatus[k] = pumpstatus(pr, k, -dh); // Note: dh is head gain for pumps.
        }

        // Check and update status for non-fixed Flow Control Valves (FCVs).
        if (link.Type === 4 && hyd.LinkSetting[k] !== MISSING) { // Assuming FCV is 4.
            hyd.LinkStatus[k] = fcvstatus(pr, k, status, hyd.NodeHead[n1],
                hyd.NodeHead[n2]);
        }

        // Check for flow conditions related to full or empty tanks.
        if (n1 > net.Njuncs || n2 > net.Njuncs) {
            tankstatus(pr, k, n1, n2);
        }

        // If a status change occurred, set the change flag and log it if reporting is full.
        if (status !== hyd.LinkStatus[k]) {
            change = 1;
            if (rpt.Statflag === FULL) {
                writestatchange(pr, k, status, hyd.LinkStatus[k]);
            }
        }
    }
    return change; // Return whether any status change occurred.
};

/**
 * @function cvstatus
 * @description Updates the status of a check valve (CV) link. Check valves prevent reverse flow.
 *              This function determines if the valve should be open or closed based on head difference and flow.
 * @param pr The Project object.
 * @param s The current status of the link.
 * @param dh The head difference across the link.
 * @param q The flow rate through the link.
 * @returns The new status of the check valve.
 */
const cvstatus = (pr: Project, s: StatusType, dh: number, q: number): StatusType => {
    const hyd = pr.hydraul;

    // If there's a significant head difference, determine status based on flow direction.
    if (ABS(dh) > hyd.Htol) {
        if (dh < -hyd.Htol) return  StatusType.CLOSED; // Head suggests reverse flow, close valve.
        else if (q < -hyd.Qtol) return  StatusType.CLOSED; // Flow is negative (reverse), close valve.
        else return  StatusType.OPEN; // Otherwise, open valve.
    }
    // If head difference is negligible, rely on flow direction.
    else {
        if (q < -hyd.Qtol) return  StatusType.CLOSED; // Flow is negative (reverse), close valve.
        else return s; // Otherwise, maintain current status.
    }
};

/**
 * @function pumpstatus
 * @description Updates the status of an open pump. It checks if the current head gain exceeds
 *              the pump's maximum head capacity, potentially changing its status to XHEAD.
 * @param pr The Project object.
 * @param k The index of the link representing the pump.
 * @param dh The head gain across the pump.
 * @returns The new status of the pump.
 */
const pumpstatus = (pr: Project, k: number, dh: number): StatusType => {
    const hyd = pr.hydraul;
    const net = pr.network;

    let p: number;    // Index of the pump within the pump array.
    let hmax: number; // Maximum head the pump can deliver.

    // Find the pump object corresponding to the link index.
    p = findpump(net, k);
    // Determine the maximum head based on pump type.
    if (net.Pump[p].Ptype === PumpType.CONST_HP) {
        hmax = BIG; // Constant HP pumps have a very large effective max head.
    }
    else {
        // For other pump types, calculate max head based on speed-adjusted shut-off head.
        hmax = SQR(hyd.LinkSetting[k]) * net.Pump[p].Hmax;
    }

    // If the current head gain exceeds the pump's maximum head plus tolerance, set status to XHEAD.
    if (dh > hmax + hyd.Htol) return StatusType.XHEAD;

    // No check is made for flow exceeding pump's max flow in this function.
    return StatusType.OPEN; // Otherwise, the pump remains open.
};

/**
 * @function prvstatus
 * @description Updates the status of a Pressure Reducing Valve (PRV). A PRV maintains a set downstream pressure.
 *              This function evaluates the valve's status (ACTIVE, OPEN, CLOSED) based on upstream/downstream heads
 *              and the valve's setting.
 * @param pr The Project object.
 * @param k The index of the link representing the PRV.
 * @param s The current status of the PRV.
 * @param hset The set head (downstream pressure) for the PRV.
 * @param h1 The head at the upstream node.
 * @param h2 The head at the downstream node.
 * @returns The new status of the PRV.
 */
const prvstatus = (pr: Project, k: number, s: StatusType, hset: number,
    h1: number, h2: number): StatusType => {
    const hyd = pr.hydraul;

    let status: StatusType;             // The new status for the valve.
    let hml: number;                   // Head loss when the valve is fully opened.
    let htol: number;                  // Head tolerance.
    let link: Slink;                   // Reference to the link object.

    htol = hyd.Htol;
    link = pr.network.Link[k];

    // Calculate the head loss if the valve were fully open.
    hml = link.Km * SQR(hyd.LinkFlow[k]);

    // Rules for updating the valve's status based on its current state.
    status = s;
    switch (s) {
        case StatusType.ACTIVE: // If currently active (controlling pressure).
            if (hyd.LinkFlow[k] < -hyd.Qtol) status = StatusType.CLOSED; // If reverse flow, close.
            else if (h1 - hml < hset - htol) status = StatusType.OPEN; // If upstream head is too low to control, open.
            else status = StatusType.ACTIVE; // Otherwise, remain active.
            break;

        case StatusType.OPEN: // If currently open.
            if (hyd.LinkFlow[k] < -hyd.Qtol) status = StatusType.CLOSED; // If reverse flow, close.
            else if (h2 >= hset + htol) status = StatusType.ACTIVE; // If downstream head exceeds set point, activate control.
            else status = StatusType.OPEN; // Otherwise, remain open.
            break;

        case StatusType.CLOSED: // If currently closed.
            if (h1 >= hset + htol && h2 < hset - htol) status = StatusType.ACTIVE; // Conditions for activating control.
            else if (h1 < hset - htol && h1 > h2 + htol) status = StatusType.OPEN; // Conditions for opening.
            else status = StatusType.CLOSED; // Otherwise, remain closed.
            break;

        case StatusType.XPRESSURE: // If currently in an exceeded pressure state.
            if (hyd.LinkFlow[k] < -hyd.Qtol) status = StatusType.CLOSED; // If reverse flow, close.
            break;

        default:
            break;
    }
    return status; // Return the determined new status.
};

/**
 * @function psvstatus
 * @description Updates the status of a Pressure Sustaining Valve (PSV). A PSV maintains a set upstream pressure.
 *              This function evaluates the valve's status (ACTIVE, OPEN, CLOSED) based on upstream/downstream heads
 *              and the valve's setting.
 * @param pr The Project object.
 * @param k The index of the link representing the PSV.
 * @param s The current status of the PSV.
 * @param hset The set head (upstream pressure) for the PSV.
 * @param h1 The head at the upstream node.
 * @param h2 The head at the downstream node.
 * @returns The new status of the PSV.
 */
const psvstatus = (pr: Project, k: number, s: StatusType, hset: number,
    h1: number, h2: number): StatusType => {
    const hyd = pr.hydraul;

    let status: StatusType;             // The new status for the valve.
    let hml: number;                   // Head loss when the valve is fully opened.
    let htol: number;                  // Head tolerance.
    let link: Slink;                   // Reference to the link object.

    htol = hyd.Htol;
    link = pr.network.Link[k];

    // Calculate the head loss if the valve were fully open.
    hml = link.Km * SQR(hyd.LinkFlow[k]);

    // Rules for updating the valve's status based on its current state.
    status = s;
    switch (s) {
        case StatusType.ACTIVE: // If currently active (controlling pressure).
            if (hyd.LinkFlow[k] < -hyd.Qtol) status = StatusType.CLOSED; // If reverse flow, close.
            else if (h2 + hml > hset + htol) status = StatusType.OPEN; // If downstream head is too high, open.
            else status =StatusType.ACTIVE; // Otherwise, remain active.
            break;

        case StatusType.OPEN: // If currently open.
            if (hyd.LinkFlow[k] < -hyd.Qtol) status = StatusType.CLOSED; // If reverse flow, close.
            else if (h1 < hset - htol) status = StatusType.ACTIVE; // If upstream head drops below set point, activate control.
            else status = StatusType.OPEN; // Otherwise, remain open.
            break;

        case StatusType.CLOSED: // If currently closed.
            if (h2 > hset + htol && h1 > h2 + htol) status = StatusType.OPEN; // Conditions for opening.
            else if (h1 >= hset + htol && h1 > h2 + htol) status = StatusType.ACTIVE; // Conditions for activating control.
            else status = StatusType.CLOSED; // Otherwise, remain closed.
            break;

        case StatusType.XPRESSURE: // If currently in an exceeded pressure state.
            if (hyd.LinkFlow[k] < -hyd.Qtol) status = StatusType.CLOSED; // If reverse flow, close.
            break;

        default:
            break;
    }
    return status; // Return the determined new status.
};

/**
 * @function fcvstatus
 * @description Updates the status of a Flow Control Valve (FCV). An FCV maintains a set flow rate.
 *              This function determines if the valve should be active or in an exceeded flow state (XFCV).
 * @param pr The Project object.
 * @param k The index of the link representing the FCV.
 * @param s The current status of the FCV.
 * @param h1 The head at the upstream node.
 * @param h2 The head at the downstream node.
 * @returns The new status of the FCV.
 */
const fcvstatus = (pr: Project, k: number, s: StatusType, h1: number, h2: number): StatusType => {
    const hyd = pr.hydraul;
    let status: StatusType;            // The new status for the valve.

    status = s;
    // If there's a significant reverse head difference, set status to XFCV.
    if (h1 - h2 < -hyd.Htol) {
        status = StatusType.XFCV;
    }
    // If there's significant reverse flow, set status to XFCV.
    else if (hyd.LinkFlow[k] < -hyd.Qtol) {
        status = StatusType.XFCV;
    }
    // If currently in XFCV state and flow meets or exceeds the setting, activate the valve.
    else if (s === StatusType.XFCV && hyd.LinkFlow[k] >= hyd.LinkSetting[k]) {
        status = StatusType.ACTIVE;
    }
    return status; // Return the determined new status.
};

/**
 * @function tankstatus
 * @description Closes links flowing into a full tank or out of an empty tank. This prevents unrealistic
 *              hydraulic behavior when tanks reach their capacity limits.
 * @param pr The Project object.
 * @param k The index of the link connected to the tank.
 * @param n1 The index of the start node of the link.
 * @param n2 The index of the end node of the link.
 */
const tankstatus = (pr: Project, k: number, n1: number, n2: number): void => {
    const net = pr.network;
    const hyd = pr.hydraul;

    let i: number, n: number;
    let h: number, q: number;
    let tank: Stank;
    let link: Slink = net.Link[k];

    // If the link is already closed, no further action is needed.
    if (hyd.LinkStatus[k] <= StatusType.CLOSED) return;

    // Identify which node is the tank and adjust flow direction accordingly.
    q = hyd.LinkFlow[k];
    i = n1 - net.Njuncs; // Check if n1 is a tank node.
    if (i <= 0) {
        i = n2 - net.Njuncs; // Check if n2 is a tank node.
        if (i <= 0) return; // If neither is a tank, exit.
        // Swap nodes and reverse flow if n2 was the tank.
        n = n1;
        n1 = n2;
        n2 = n;
        q = -q;
    }

    // Ignore reservoirs (tanks with zero area, implying infinite capacity).
    tank = net.Tank[i];
    if (tank.A === 0.0) return;

    // Calculate the head difference across the link.
    h = hyd.NodeHead[n1] - hyd.NodeHead[n2];

    // If the tank is full and cannot overflow, prevent flow into it.
    if (hyd.NodeHead[n1] >= tank.Hmax - hyd.Htol && !tank.CanOverflow) {
        // Case 1: If the link is a pump discharging into the tank.
        if (link.Type === 3) { // Assuming PUMP is 3.
            if (link.N2 === n1) hyd.LinkStatus[k] = StatusType.TEMPCLOSED; // Temporarily close the pump.
        }
        // Case 2: If downstream head is greater than tank head (e.g., an outflow check valve would close).
        else if (cvstatus(pr, StatusType.OPEN, h, q) === StatusType.CLOSED) {
            hyd.LinkStatus[k] = StatusType.TEMPCLOSED; // Temporarily close the link.
        }
    }

    // If the tank is empty, prevent flow out of it.
    if (hyd.NodeHead[n1] <= tank.Hmin + hyd.Htol) {
        // Case 1: If the link is a pump discharging from the tank.
        if (link.Type === 3) { // Assuming PUMP is 3.
            if (link.N1 === n1) hyd.LinkStatus[k] = StatusType.TEMPCLOSED; // Temporarily close the pump.
        }
        // Case 2: If tank head is greater than downstream head (e.g., a closed outflow check valve would open).
        else if (cvstatus(pr, StatusType.CLOSED, h, q) === StatusType.OPEN) {
            hyd.LinkStatus[k] = StatusType.TEMPCLOSED; // Temporarily close the link.
        }
    }
};

