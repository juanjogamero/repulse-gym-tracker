import test from "node:test";import assert from "node:assert/strict";import {messages,madridDay,messageIndex,motivationFor} from "../supabase/functions/repulse-push/motivation.mjs";
test("365 original unique messages",()=>{assert.equal(messages.length,365);assert.equal(new Set(messages).size,365);assert.ok(messages.every(m=>m.length>15&&m.length<180))});
test("all 365 slots have a complete cycle without repetition",()=>{for(let s=0;s<365;s++)assert.equal(new Set(Array.from({length:365},(_,d)=>messageIndex(21000+d,s))).size,365)});
test("different slots get different messages every day",()=>{for(let d=0;d<365;d++)assert.equal(new Set(Array.from({length:365},(_,s)=>messageIndex(21000+d,s))).size,365)});
test("Madrid date and DST",()=>{assert.equal(madridDay(new Date("2026-07-01T22:00:00Z")),madridDay(new Date("2026-07-02T00:00:00Z")));assert.equal(madridDay(new Date("2026-12-01T23:00:00Z")),madridDay(new Date("2026-12-02T00:00:00Z")));assert.notEqual(motivationFor(0,new Date("2026-12-15T16:30:00Z")),motivationFor(1,new Date("2026-12-15T16:30:00Z")))});

test("each original phrase includes a varied emoji",()=>{assert.equal(messages.length,365);assert.ok(messages.every(m=>/\p{Extended_Pictographic}/u.test(m)));assert.ok(new Set(messages.map(m=>m.split(" ").at(-1))).size>=12)});
