/*
 ******************************************************************************
 Project:      OWA EPANET
 Version:      2.2
 Module:       smatrix.c
 Description:  solves a sparse set of linear equations
 Authors:      see AUTHORS
 Copyright:    see AUTHORS
 License:      see LICENSE
 Last Updated: 05/15/2019
 ******************************************************************************
*/
/*
 This module contains the sparse matrix routines used to solve a network's
 hydraulic equations. The functions exported by this module are:
   createsparse() -- called from openhyd() in HYDRAUL.C
   freesparse()   -- called from closehyd() in HYDRAUL.C
   linsolve()     -- called from netsolve() in HYDRAUL.C
*/

import { ERRCODE, Network, Project, Smatrix ,Padjlist,Sadjlist} from "./types.h";
import {freeadjlists,buildadjlists} from './Funcs.h/index'

// The multiple minimum degree re-ordering routine (see genmmd.c)
// extern int genmmd(int *neqns, int *xadj, int *adjncy, int *invp, int *perm,
//                   int *delta, int *dhead, int *qsize, int *llist, int *marker,
//                   int *maxint, int *nofsub);

// Exported functions
declare type  createsparse=(pr:Project)=>number;
declare type   freesparse=(pr:Project )=>void;
declare type   linsolve=(y:Smatrix, x:number)=>number;

// Local functions
type    allocsmatrix=(sx:Smatrix , n:number, m:number)=>number
type    alloclinsolve=(sx:Smatrix , n:number)=>number
type    localadjlists=(nt:Network ,sx: Smatrix )=>number
type    paralink=(nt:Network , sx:Smatrix , n:number, m:number, s:number )=>number
type    xparalinks=(nt:Network)=>void;
type    reordernodes=(pr:Project )=>number;
type    factorize=(pr:Project)=>number
type    growlist=(pr:Project , n:number)=>number
type    newlink=(pr:Project , p:Padjlist)=>number
type    linked=(nt:Network , d:number, n:number)=>number
type    addlink=(nt:Network , m:number, n:number, h:number)=>number
type    storesparse=(pr:Project, n:number)=>number
type    sortsparse=(sx:Smatrix , n:number)=>number
type    transpose=(n:number, m:number[] ,t:number[], s:number[], l:number[],
                         r:number[], z:number[], y:number[])=>void


/*************************************************************************
* Timer macros
**************************************************************************/
 //#define cleartimer(tmr) (tmr = 0.0)
 //#define starttimer(tmr) (tmr -= ((double) clock()/CLOCKS_PER_SEC));
 //#define stoptimer(tmr)  (tmr += ((double) clock()/CLOCKS_PER_SEC));
 //#define gettimer(tmr)   (tmr)


/*************************************************************************
* The following data type implements a timer
**************************************************************************/
// typedef double timer;
// timer    SmatrixTimer;


export const  createsparse:createsparse=(pr)=>
/*
**--------------------------------------------------------------
** Input:   none
** Output:  returns error code
** Purpose: creates sparse representation of coeff. matrix
**--------------------------------------------------------------
*/
{
   const net:Network = pr.network;
    const sm:Smatrix = pr.hydraul.smatrix;

    let errcode =0;

//    cleartimer(SmatrixTimer);
//    starttimer(SmatrixTimer);

    // Allocate sparse matrix data structures
    errcode = allocsmatrix(sm, net.Nnodes, net.Nlinks);
    if (errcode) return errcode;

    // Build a local version of node-link adjacency lists
    // with parallel links removed
    errcode = localadjlists(net, sm);
    if (errcode) return errcode;

    // Re-order nodes to minimize number of non-zero coeffs.
    // in factorized solution matrix
    ERRCODE(reordernodes(pr));

    // Factorize solution matrix by updating adjacency lists
    // with non-zero connections due to fill-ins
    sm.Ncoeffs = net.Nlinks;
    ERRCODE(factorize(pr));

    // Allocate memory for sparse storage of positions of non-zero
    // coeffs. and store these positions in vector NZSUB
    ERRCODE(storesparse(pr, net.Njuncs));

    // Free memory used for local adjacency lists and sort
    // row indexes in NZSUB to optimize linsolve()
    freeadjlists(net);
    ERRCODE(sortsparse(sm, net.Njuncs));

    // Allocate memory used by linear eqn. solver
    ERRCODE(alloclinsolve(sm, net.Nnodes));

    // Re-build adjacency lists for future use
    ERRCODE(buildadjlists(net));
    return errcode;
}


export const  allocsmatrix:allocsmatrix=( sm, Nnodes, Nlinks)=>
/*
**--------------------------------------------------------------
** Input:   none
** Output:  returns error code
** Purpose: allocates memory for representing a sparse matrix
**--------------------------------------------------------------
*/
{
    let errcode =0;

    // Memory for linear eqn. solver allocated in alloclinsolve().
    sm.Aij = [];
    sm.Aii = [];
    sm.F = [];
    sm.temp = [];
    sm.link = [];
    sm.first = [];

    // Memory for representing sparse matrix data structure
    sm.Order = new Array(Nnodes + 1).fill(0);
    sm.Row   = new Array(Nnodes + 1).fill(0);
    sm.Ndx   = new Array(Nlinks + 1).fill(0);
    // ERRCODE(MEMCHECK(sm.Order));
    // ERRCODE(MEMCHECK(sm.Row));
    // ERRCODE(MEMCHECK(sm.Ndx));
    return errcode;
}


const alloclinsolve:alloclinsolve=(sm,n)=>
/*
**--------------------------------------------------------------
** Input:   none
** Output:  returns error code
** Purpose: allocates memory used by linear eqn. solver.
**--------------------------------------------------------------
*/
{
    let errcode:number =0;
    n = n + 1;    // All arrays are 1-based

    sm.Aij   = new Array(sm.Ncoeffs + 1).fill(0);  // number[]
    sm.Aii   = new Array(n).fill(0);               // number[]
    sm.F     = new Array(n).fill(0);               // number[]
    sm.temp  = new Array(n).fill(0);               // number[]
    sm.link  = new Array(n).fill(0);               // number[]
    sm.first = new Array(n).fill(0);               // number[]

    // ERRCODE(MEMCHECK(sm.Aij));
    // ERRCODE(MEMCHECK(sm.Aii));
    // ERRCODE(MEMCHECK(sm.F));
    // ERRCODE(MEMCHECK(sm.temp));
    // ERRCODE(MEMCHECK(sm.link));
    // ERRCODE(MEMCHECK(sm.first));
    return errcode;
}


export const freesparse: freesparse = (pr) => {
    const sm: Smatrix = pr.hydraul.smatrix;
    
    //sm.Order  = null;
    //sm.Row    = null;
    //sm.Ndx    = null;
    //sm.XLNZ   = null;
    //sm.NZSUB  = null;
    //sm.LNZ    = null;

    //sm.Aij    = null;
    //sm.Aii    = null;
    //sm.F      = null;
    //sm.temp   = null;
    //sm.link   = null;
    //sm.first  = null; here i will see how to help the garbage collector to free those memory
};


const localadjlists:localadjlists=(net, sm)=>
/*
**--------------------------------------------------------------
** Input:   none
** Output:  returns error code
** Purpose: builds linked list of non-parallel links adjacent to each node
**--------------------------------------------------------------
*/
{
    let i: number;
    let j: number;
    let k: number;

    let pmark: number = 0;      // parallel link marker
    let errcode: number = 0;

    let alink: Padjlist;        // assuming Padjlist is a defined interface or class


    // Create an array of adjacency lists
    freeadjlists(net);
    net.Adjlist = new Array<Padjlist | null>(net.Nnodes + 1).fill(null);
    // if (net.Adjlist == NULL) return 101;

    // For each link, update adjacency lists of its end nodes
    for (k = 1; k <= net.Nlinks; k++)
    {
        i = net.Link[k].N1;
        j = net.Link[k].N2;
        pmark = paralink(net, sm, i, j, k);  // Parallel link check

        // Include link in start node i's list
        // Add link to node i's list
        const alink1: Sadjlist = {
            node: pmark ? 0 : j,
            link: k,
            next: net.Adjlist[i] ?? null
        };
        net.Adjlist[i] = alink1;

// Add link to node j's list
        const alink2: Sadjlist = {
           node: pmark ? 0 : i,
           link: k,
           next: net.Adjlist[j] ?? null
        };
        net.Adjlist[j] = alink2;

    }

    // Remove parallel links from adjacency lists
    xparalinks(net);
    return errcode;
}


const paralink:paralink=(net, sm, i,  j,  k)=>
/*
**--------------------------------------------------------------
** Input:   i = index of start node of link
**          j = index of end node of link
**          k = link index
** Output:  returns 1 if link k parallels another link, else 0
** Purpose: checks for parallel links between nodes i and j
**
**--------------------------------------------------------------
*/
{
    let alink:Padjlist;
    for (alink = net.Adjlist[i]; alink != null; alink = alink.next)
    {
        // Link || to k (same end nodes)
        if (alink.node == j)
        {
            // Assign Ndx entry to this link
            sm.Ndx[k] = alink.link;
            return(1);
        }
    }
    // Ndx entry if link not parallel
    sm.Ndx[k] = k;
    return(0);
}


const xparalinks:xparalinks=(net)=>
/*
**--------------------------------------------------------------
** Input:   none
** Output:  none
** Purpose: removes parallel links from nodal adjacency lists
**--------------------------------------------------------------
*/
{
    let  i:number;
    let alink:Padjlist;     // Current item in adjacency list
    let blink:Padjlist;       // Previous item in adjacency list

    // Scan adjacency list of each node
    for (i = 1; i <= net.Nnodes; i++)
    {
        alink = net.Adjlist[i];               // First item in list
        blink = null;
        while (alink != null)
        {
            if (alink.node == 0)              // Parallel link marker found
            {
                if (blink == null)             // This holds at start of list
                {
                    net.Adjlist[i] = alink.next;
                    // free(alink);                // Remove item from list
                    alink = net.Adjlist[i];
                }
                else                           // This holds for interior of list
                {
                    blink.next = alink.next;
                    // free(alink);                // Remove item from list
                    alink = blink.next;
                }
            }
            else
            {
                blink = alink;                // Move to next item in list
                alink = alink.next;
            }
        }
    }
}


const reordernodes:reordernodes=(pr)=>
/*
**--------------------------------------------------------------
** Input:   none
** Output:  returns 1 if successful, 0 if not
** Purpose: re-orders nodes to minimize # of non-zeros that
**          will appear in factorized solution matrix
**--------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const sm:Smatrix = pr.hydraul.smatrix;

    let k: number;
    let knode: number;
    let m: number;
    let njuncs: number;
    let nlinks: number;

    let delta: number = -1;
    let nofsub: number = 0;
    let maxint: number = Number.MAX_SAFE_INTEGER; // Equivalent to INT_MAX
    let errcode: number;
    let alink:Padjlist;
    // Local versions of node adjacency lists
    let adjncy: number[] | null = null;
    let xadj: number[] | null = null;

    // Work arrays
    let dhead: number[] | null = null;
    let qsize: number[] | null = null;
    let llist: number[] | null = null;
    let marker: number[] | null = null;


    // Default ordering
    for (k = 1; k <= net.Nnodes; k++)
    {
        sm.Row[k] = k;
        sm.Order[k] = k;
    }
    njuncs = net.Njuncs;
    nlinks = net.Nlinks;

    // Allocate memory
   // Allocate and zero-initialize integer arrays in TypeScript
    adjncy= new Array(2 * nlinks + 1).fill(0);
    xadj = new Array(njuncs + 2).fill(0);
    dhead = new Array(njuncs + 1).fill(0);
    qsize = new Array(njuncs + 1).fill(0);
    llist = new Array(njuncs + 1).fill(0);
    marker = new Array(njuncs + 1).fill(0);

    if (adjncy && xadj && dhead && qsize && llist && marker)
    {
        // Create local versions of node adjacency lists
        xadj[1] = 1;
        m = 1;
        for (k = 1; k <= njuncs; k++)
        {
            for (alink = net.Adjlist[k]; alink != null; alink = alink.next)
            {
                knode = alink.node;
                if (knode > 0 && knode <= njuncs)
                {
                    adjncy[m] = knode;
                    m++;
                }
            }
            xadj[k+1] = m;
        }

        // Generate a multiple minimum degree node re-ordering
        genmmd(njuncs, xadj, adjncy, sm.Row, sm.Order, delta,
               dhead, qsize, llist, marker, maxint, nofsub);
        errcode = 0;
    }
    else errcode = 101;  //insufficient memory

    // Free memory
    //FREE(adjncy);
    // FREE(xadj);
    // FREE(dhead);
    // FREE(qsize);
    // FREE(llist);
    // FREE(marker);
    return errcode;
}


const factorize:factorize=(pr)=>
/*
**--------------------------------------------------------------
** Input:   none
** Output:  returns error code
** Purpose: symbolically factorizes the solution matrix in
**          terms of its adjacency lists
**--------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const sm:Smatrix = pr.hydraul.smatrix;
    
    
    let k: number;
    let knode: number;
    let errcode = 0;
    let alink:Padjlist;
    // Find degree of each junction node
    sm.Degree = new Array<number>(net.Nnodes + 1).fill(0);

    //if (sm.Degree == NULL) return 101;

    // NOTE: For purposes of node re-ordering, Tanks (nodes with
    //       indexes above Njuncs) have zero degree of adjacency.

    for (k = 1; k <= net.Njuncs; k++)
    {
        for (alink = net.Adjlist[k]; alink != null; alink = alink.next)
        {
            if (alink.node > 0) sm.Degree[k]++;
        }
    }

    // Augment each junction's adjacency list to account for
    // new connections created when solution matrix is solved.
    // NOTE: Only junctions (indexes <= Njuncs) appear in solution matrix.
    for (k = 1; k <= net.Njuncs; k++)          // Examine each junction
    {
        knode = sm.Order[k];                   // Re-ordered index
        if (!growlist(pr, knode))               // Augment adjacency list
        {
            errcode = 101;
            break;
        }
        sm.Degree[knode] = 0;                  // In-activate node
    }
    //free(sm.Degree);
    return errcode;
}


const growlist:growlist=(pr, knode)=>
/*
**--------------------------------------------------------------
** Input:   knode = node index
** Output:  returns 1 if successful, 0 if not
** Purpose: creates new entries in knode's adjacency list for
**          all unlinked pairs of active nodes that are
**          adjacent to knode
**--------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const sm:Smatrix = pr.hydraul.smatrix;

    let node:number;
    let alink:Padjlist;
    // Iterate through all nodes connected to knode
    for (alink = net.Adjlist[knode]; alink != null; alink = alink . next)
    {
        node = alink.node;                   // End node of connecting link
        if (node > 0 && sm.Degree[node] > 0) // End node is active
        {
            sm.Degree[node]--;           // Reduce degree of adjacency
            if (!newlink(pr, alink))      // Add to adjacency list
            {
                return 0;
            }
        }
  }
  return 1;
}


const newlink:newlink=(pr, alink)=>
/*
**--------------------------------------------------------------
** Input:   alink = element of node's adjacency list
** Output:  returns 1 if successful, 0 if not
** Purpose: links end of current adjacent link to end nodes of
**          all links that follow it on adjacency list
**--------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const sm:Smatrix = pr.hydraul.smatrix;

    let inode:number;
    let jnode:number;
    let blink:Padjlist;
    // Scan all entries in adjacency list that follow anode.
              // End node of connection to anode
    if (alink!=null){
        inode = alink.node;    
        for (blink = alink.next; blink != null; blink = blink.next)
       {
        jnode = blink.node;          // End node of next connection

        // If jnode still active, and inode not connected to jnode,
        // then add a new connection between inode and jnode.
        if (jnode > 0 && sm.Degree[jnode] > 0)  // jnode still active
            {
            if (!linked(net, inode, jnode))      // inode not linked to jnode
               {
                // Since new connection represents a non-zero coeff.
                // in the solution matrix, update the coeff. count.
                sm.Ncoeffs++;

                // Update adjacency lists for inode  jnode to
                // reflect the new connection.
                if (!addlink(net, inode, jnode, sm.Ncoeffs)) return 0;
                if (!addlink(net, jnode, inode, sm.Ncoeffs)) return 0;
                sm.Degree[inode]++;
                sm.Degree[jnode]++;
                }
            }
        }
    }
    return 1;
}


const linked:linked=(net,  i, j)=>
/*
**--------------------------------------------------------------
** Input:   i = node index
**          j = node index
** Output:  returns 1 if nodes i and j are linked, 0 if not
** Purpose: checks if nodes i and j are already linked.
**--------------------------------------------------------------
*/
{
    let alink:Padjlist;
    for (alink = net.Adjlist[i]; alink != null; alink = alink.next)
    {
        if (alink.node == j) return 1;
    }
    return 0;
}


const addlink:addlink=(net,  i,j,  n)=>
/*
**--------------------------------------------------------------
** Input:   i = node index
**          j = node index
**          n = link index
** Output:  returns 1 if successful, 0 if not
** Purpose: augments node i's adjacency list with node j
**--------------------------------------------------------------
*/
{
    let alink:Padjlist;
    alink= {
        node: j,
        link: n,
        next: net.Adjlist[i] // previous head of the list
    };
    net.Adjlist[i] = alink;
    return 1;

}


const storesparse=(pr,  n)=>
/*
**--------------------------------------------------------------
** Input:   n = number of rows in solution matrix
** Output:  returns error code
** Purpose: stores row indexes of non-zeros of each column of
**          lower triangular portion of factorized matrix
**--------------------------------------------------------------
*/
{
    const net:Network = pr.network;
    const sm :Smatrix  = pr.hydraul.smatrix;

    let i: number;
    let ii: number;
    let j: number;
    let k: number;
    let l: number;
    let m: number;

    let errcode = 0;

    let alink: Padjlist;
  

    // Allocate sparse matrix storage
    sm.XLNZ  = new Array<number>(n + 2).fill(0);
    sm.NZSUB = new Array<number>(sm.Ncoeffs + 2).fill(0);
    sm.LNZ   = new Array<number>(sm.Ncoeffs + 2).fill(0);
    //ERRCODE(MEMCHECK(sm.XLNZ));
    // ERRCODE(MEMCHECK(sm.NZSUB));
    // ERRCODE(MEMCHECK(sm.LNZ));
    if (errcode) return errcode;

    // Generate row index pointers for each column of matrix
    k = 0;
    sm.XLNZ[1] = 1;
    for (i = 1; i <= n; i++)            // column
    {
        m = 0;
        ii = sm.Order[i];
        for (alink = net.Adjlist[ii]; alink != null; alink = alink.next)
        {
            if (alink.node == 0) continue;
            j = sm.Row[alink.node];    // row
            l = alink.link;
            if (j > i && j <= n)
            {
                m++;
                k++;
                sm.NZSUB[k] = j;
                sm.LNZ[k] = l;
            }
        }
        sm.XLNZ[i+1] = sm.XLNZ[i] + m;
    }
    return errcode;
}


const sortsparse:sortsparse=(sm, n) =>
/*
**--------------------------------------------------------------
** Input:   n = number of rows in solution matrix
** Output:  returns eror code
** Purpose: puts row indexes in ascending order in NZSUB
**--------------------------------------------------------------
*/
{
    let i: number;
    let k: number;

    let xlnzt: number[];
    let nzsubt: number[];
    let lnzt: number[];
    let nzt: number[];

    let errcode = 0;

// References to existing arrays
    let LNZ = sm.LNZ;
    let XLNZ = sm.XLNZ;
    let NZSUB = sm.NZSUB;


    xlnzt  = new Array(n + 2).fill(0);
    nzsubt = new Array(sm.Ncoeffs + 2).fill(0);
    lnzt   = new Array(sm.Ncoeffs + 2).fill(0);
    nzt    = new Array(n + 2).fill(0);

    // ERRCODE(MEMCHECK(xlnzt));
    // ERRCODE(MEMCHECK(nzsubt));
    // ERRCODE(MEMCHECK(lnzt));
    // ERRCODE(MEMCHECK(nzt));
    if (!errcode)
    {
        // Count # non-zeros in each row
        for (i = 1; i <= n; i++) nzt[i] = 0;
        for (i = 1; i <= n; i++)
        {
            for (k = XLNZ[i]; k < XLNZ[i+1]; k++) nzt[NZSUB[k]]++;
        }
        xlnzt[1] = 1;
        for (i = 1; i <= n; i++) xlnzt[i+1] = xlnzt[i] + nzt[i];

        // Transpose matrix twice to order column indexes
        transpose(n, XLNZ, NZSUB, LNZ, xlnzt, nzsubt, lnzt, nzt);
        transpose(n, xlnzt, nzsubt, lnzt, XLNZ, NZSUB, LNZ, nzt);
    }
    
    // Reclaim memory
    //free(xlnzt);
    // free(nzsubt);
    // free(lnzt);
    // free(nzt);
    return errcode;
}


const transpose:transpose=( n,  il,  jl,  xl,  ilt,  jlt, xlt,  nzt)=>
/*
**---------------------------------------------------------------------
** Input:   n = matrix order
**          il,jl,xl = sparse storage scheme for original matrix
**          nzt = work array
** Output:  ilt,jlt,xlt = sparse storage scheme for transposed matrix
** Purpose: Determines sparse storage scheme for transpose of a matrix
**---------------------------------------------------------------------
*/
{
    let i: number;
    let j: number;
    let k: number;
    let kk: number;

    for (i = 1; i <= n; i++) nzt[i] = 0;
    for (i = 1; i <= n; i++)
    {
        for (k = il[i]; k < il[i+1]; k++)
        {
            j = jl[k];
            kk = ilt[j] + nzt[j];
            jlt[kk] = i;
            xlt[kk] = xl[k];
            nzt[j]++;
        }
    }
}


export const  linsolve:linsolve=(sm,  n)=>
/*
**--------------------------------------------------------------
** Input:   sm   = sparse matrix struct
            n    = number of equations
** Output:  sm.F = solution values
**          returns 0 if solution found, or index of
**          equation causing system to be ill-conditioned
** Purpose: solves sparse symmetric system of linear
**          equations using Cholesky factorization
**
** NOTE:   This procedure assumes that the solution matrix has
**         been symbolically factorized with the positions of
**         the lower triangular, off-diagonal, non-zero coeffs.
**         stored in the following integer arrays:
**            XLNZ  (start position of each column in NZSUB)
**            NZSUB (row index of each non-zero in each column)
**            LNZ   (position of each NZSUB entry in Aij array)
**
**  This procedure has been adapted from subroutines GSFCT and
**  GSSLV in the book "Computer Solution of Large Sparse
**  Positive Definite Systems" by A. George and J. W-H Liu
**  (Prentice-Hall, 1981).
**--------------------------------------------------------------
*/
{
    let Aii  :number[]= sm.Aii;
    let Aij  :number[]= sm.Aij;
    let B    :number[]= sm.F;
    let temp :number[]= sm.temp;
    let LNZ   :number[]  = sm.LNZ;
    let XLNZ  :number[]  = sm.XLNZ;
    let NZSUB :number[]  = sm.NZSUB;
    let link  :number[]  = sm.link;
    let first :number[]  = sm.first;

    let i: number;
    let istop: number;
    let istrt: number;
    let isub: number;
    let j: number;
    let k: number;
    let kfirst: number;
    let newk: number;

    let bj: number;
    let diagj: number;
    let ljk: number;


    temp  = new Array(n + 1).fill(0);  
    link  = new Array(n + 1).fill(0);  
    first = new Array(n + 1).fill(0);  
   // Begin numerical factorization of matrix A into L
   //   Compute column L(*,j) for j = 1,...n
   for (j = 1; j <= n; j++)
   {
      // For each column L(*,k) that affects L(*,j):
      diagj = 0.0;
      newk = link[j];
      k = newk;
      while (k != 0)
      {
         // Outer product modification of L(*,j) by
         // L(*,k) starting at first[k] of L(*,k)
         newk = link[k];
         kfirst = first[k];
         ljk = Aij[LNZ[kfirst]];
         diagj += ljk*ljk;
         istrt = kfirst + 1;
         istop = XLNZ[k+1] - 1;
         if (istop >= istrt)
         {

	     // Before modification, update vectors 'first'
	     // and 'link' for future modification steps
            first[k] = istrt;
            isub = NZSUB[istrt];
            link[k] = link[isub];
            link[isub] = k;

	    // The actual mod is saved in vector 'temp'
            for (i = istrt; i <= istop; i++)
            {
               isub = NZSUB[i];
               temp[isub] += Aij[LNZ[i]]*ljk;
            }
         }
         k = newk;
      }

      // Apply the modifications accumulated
      // in 'temp' to column L(*,j)
      diagj = Aii[j] - diagj;
      if (diagj <= 0.0)        // Check for ill-conditioning
      {
         return j;
      }
      diagj = Math.sqrt(diagj);
      Aii[j] = diagj;
      istrt = XLNZ[j];
      istop = XLNZ[j+1] - 1;
      if (istop >= istrt)
      {
         first[j] = istrt;
         isub = NZSUB[istrt];
         link[j] = link[isub];
         link[isub] = j;
         for (i = istrt; i <= istop; i++)
         {
            isub = NZSUB[i];
            bj = (Aij[LNZ[i]] - temp[isub])/diagj;
            Aij[LNZ[i]] = bj;
            temp[isub] = 0.0;
         }
      }
   }      // next j

   // Foward substitution
   for (j = 1; j <= n; j++)
   {
      bj = B[j]/Aii[j];
      B[j] = bj;
      istrt = XLNZ[j];
      istop = XLNZ[j+1] - 1;
      if (istop >= istrt)
      {
         for (i = istrt; i <= istop; i++)
         {
            isub = NZSUB[i];
            B[isub] -= Aij[LNZ[i]]*bj;
         }
      }
   }

   // Backward substitution
   for (j = n; j >= 1; j--)
   {
      bj = B[j];
      istrt = XLNZ[j];
      istop = XLNZ[j+1] - 1;
      if (istop >= istrt)
      {
         for (i = istrt; i <= istop; i++)
         {
            isub = NZSUB[i];
            bj -= Aij[LNZ[i]]*B[isub];
         }
      }
      B[j] = bj/Aii[j];
   }
   return 0;
}
