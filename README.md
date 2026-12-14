# Fastest Top-10 Word Frequency Sprint in Node

Entry for the make.fun bounty
[Fastest Top-10 Word Frequency Sprint in Node](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636).

![make.fun bounty](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)
![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Gyokuen01/word-freq-sprint/rank.svg)
![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Gyokuen01/word-freq-sprint/reward.svg)

`main.ts` reads the text in `/input/<id>.in` (lowercase words separated by
whitespace) and writes the ten most frequent words to `/output/<id>.out`,
one `<word> <count>` per line, count descending then word ascending.

Words up to 11 letters are packed into a single exact base-27 integer
(left-aligned, so numeric order is lexicographic order) and counted in an
open-addressing table over typed arrays — no string allocation or hashing
per word, and identity is the packed word itself. Longer words are counted
in a `Map` keyed by the string. The best ten of each side are selected by
insertion against the current tenth place and merged.
