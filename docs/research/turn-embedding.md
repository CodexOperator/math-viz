# Turn: where each item sits, and how the view turns

The Turn station (`#all/turn`) shows the One Map's items as one cloud of points. The slider does not shuffle them. It turns the whole cloud rigidly, so that a different "side of understanding" faces the reader. This note says where the points come from and why the axes are these.

## The six axes
Each item gets six numbers from 0 to 1. They say how much of the item lives on each side.

| Axis | Question it answers | Example of a high value |
| --- | --- | --- |
| Algebra | Is it worked out by rewriting symbols? | `i-squared`, `conjugate`, `factorial-cancel` |
| Geometry | Is it a picture in the plane? | `modulus`, `distance`, `disk-open` |
| Motion | Does something move, turn or get traced? | `parameterization`, `orientation`, `mapping` |
| Limit | Does it rest on "as n grows" or "as z nears"? | `seq-limit`, `ratio-test`, `geometric-series` |
| Structure | Is it about what kind of set or function this is? | `entire`, `simply-connected`, `branch-cut` |
| Proof | Is it a way to argue? | `contrapositive`, `triangle-inequality`, `ml-inequality` |

Why these six:
- The course asks four kinds of question again and again: compute a value, draw a set, trace a path or a map, and prove a claim. Algebra, Geometry, Motion and Proof match those.
- Limit and Structure are the two ideas that separate complex analysis from algebra with i. Series, continuity and the integral theorems lean on limits. Analytic, entire, simply connected and the branch cut are about structure.
- Computation is folded into Algebra. In this course nearly every computation is a rewrite of symbols, so a seventh axis would almost copy Algebra.
- Seven stops (All round plus six sides) fit in one row on a 390 px phone, though "Geometry" is cut to "Geome…" there.

These are judgements, not facts about the course. The owner may change them.

## Layer 0: the owner's table
The large concepts get their numbers by hand. They are in the `HAND` table at the top of `js/turn/embedding.js`. Each row reads:

```
id  algebra geometry motion limit structure proof  reason in a few words
```

**The rule for "large":** a concept is large if at least ten other items use it (needs, uses, example, form or op links). That gave 53 concepts. The table is now the list. A concept is large because it has a row, so the owner can add or remove rows freely. `check-turn` keeps the count between 30 and 60 and notes any concept that now passes the ten-item rule but has no row.

The numbers are a first draft by the session that built the view. Each has a reason so that the owner can disagree with it line by line.

## Every other item is worked out
Every other item takes its numbers from what it links to, plus what it is.

1. **Links.** A weighted mean of its neighbours' numbers. Weights by link type: needs 1 (out) and .35 (in), uses the same, example .5 each way, form .6, op .5. A neighbour with a hand row counts 1.5 times. This runs for five passes, so items far from any hand row still settle.
2. **Its own row.** Thirteen signals from the item's own data push it toward an axis, such as: it is an algebra form (Algebra), it has a moving derivation (Algebra), it has a moving picture (Geometry and Motion), it is a proof format or a proof problem (Proof), it is a sketch problem (Geometry), it is a theorem (Proof). The signals are listed in `SIGNALS` with the weight of each.
3. **Mix.** The link mean is scaled by 0.72, the signals are added on top, and the result is kept in 0..1.
4. **A small steady offset.** Up to 0.05 per axis, from a hash of the item's id. It stops items with the same links from sitting on one point. It is the same on every build.

An open item says how it got its place. A hand row shows its reason. A worked-out item names the signals it used and how many links it averaged.

## The sides
- **All round** is the three directions in which the cloud is most spread out (principal components). It comes first on the slider.
- **The side of an axis** puts that axis straight at the reader, so it becomes depth: near items are larger and brighter. The two screen directions are the two directions of most spread among the other five axes. They are turned or mirrored in the screen plane to line up with All round, so that the picture does not flip when you move between sides.

Every side is an orthonormal 3-frame in the six-dimensional space. The place of an item at a side is just its three dot products with the frame, taken about the cloud's centre.

## The turn
Between two sides the view does not blend the pictures. It turns the six-dimensional space by a rotation R(t) that runs along the shortest path from R(0) = identity to R(1), which takes the first frame to the second. The frame drawn at time t is R(t) applied to the first frame. So every distance between items in the six-dimensional space stays the same at every instant. Only the angle from which you look changes.

How R(t) is built: both frames are completed to full bases with the same handedness. Then R = Q1 Q0ᵀ is split into its symmetric and skew parts, and the angles of R are read from the symmetric part. R(t) uses the same planes with each angle scaled by t. `check-turn` tests all of this at 51 times for every pair of sides, to 1e-9.

## Labels, nudges and honesty
At a named side only, labels that would overlap are nudged apart by a small fixed amount (`relax`, deterministic, capped). Labels that still collide are left out at that zoom and come back when you zoom in. During a turn the nudges blend from one side to the next, but nothing is re-solved, so **labels and points may cross while the view turns**. The caption says so.

Drag sideways to turn by hand toward the next side. Drag up and down to tilt. On release the view settles on the nearest side. Under reduced motion the view jumps and the caption says which side it shows.

## What is rough
- The table is one reader's judgement. The owner should read it.
- Worked-out items are pulled toward the middle (their spread is about 0.45, against about 0.72 for the hand rows). That is expected from averaging, but it means the large concepts frame the cloud and the small items fill it.
- At sides where the depth axis is weak for most items, the depth cue is faint.
