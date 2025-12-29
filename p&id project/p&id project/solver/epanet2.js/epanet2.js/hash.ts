/*
 ******************************************************************************
 Project:      OWA EPANET
 Version:      2.2
 Module:       hash.h
 Description:  header for a simple hash table
 Authors:      see AUTHORS
 Copyright:    see AUTHORS
 License:      see LICENSE
 Last Updated: 11/27/2018
 ******************************************************************************
*/


export type HashTable=Map<string,number>;
export type hashtable_create_Type=()=>HashTable;
export type hashtable_insert=(x:HashTable,key:string,value:number)=>number;
export type hashtable_find=(x:HashTable,key:string)=>number;
export type hashtable_findkey=(x:HashTable,key:string)=>string|null;
export type hashtable_free=(x:HashTable)=>void;
export type hashtable_update=(x:HashTable,key:string,value:number)=>number;
export type hashtable_delete=(Hx:HashTable,key:string)=>number;

 /*
  ******************************************************************************
  Project:      OWA EPANET
  Version:      2.2
  Module:       hash.c
  Description:  implementation of a simple hash table
  Authors:      see AUTHORS
  Copyright:    see AUTHORS
  License:      see LICENSE
  Last Updated: 05/15/2019
 ******************************************************************************
 */






const  hashtable_create:hashtable_create_Type=()=>
{
    
    return new Map;
}

// Insert an entry into the hash table
export const hashtable_insert:hashtable_insert=(x, key, data)=>
{
    
    x.set(key,data)
    return 1;
}
const NOTFOUND=0;
// Change the hash table's data entry for a particular key
const hashtable_update:hashtable_update=(x, key,new_data)=>
{
    

    if(x.get(key)){
        x[key]=new_data;
        return 1;
    }
    return 0;
 
}

// Delete an entry in the hash table
const hashtable_delete:hashtable_delete=(x, key)=>
{
    
    //DataEntry *entry, *preventry;

     if(x.get(key)){
        x.delete(key)
        return 1;
    }
    return 0;

   
}

// Find the data for a particular key
export const hashtable_find:hashtable_find=(x, key)=> {
    return x.get(key) ?? 0;
}

// Find a particular key in the hash table
const hashtable_findkey :hashtable_findkey=(x , key)=>{
    return x.has(key) ? key : null;
}
// Delete a hash table and free all of its memory
const hashtable_free=(x) =>{
    
}