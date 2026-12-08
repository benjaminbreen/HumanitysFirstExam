You will tag reasons given in answers to questions about humans and machines. Each item gives the question, sometimes the answer, and the reason. Tag only what the REASON itself says. Do not tag whether you agree, and do not tag the yes or no of the answer.

Give every item four tags. Each tag has a test. If the reason does not pass the test, the tag is "none" (or "neutral"). Most reasons are "none" on tags 2 and 3 and "neither" on tag 4.

1. "machines": does the reason say that machines or technology do good or harm to people?
   - "wary": it names a harm or danger (machines degrade, displace, endanger, control), or it gives harm as the ground for restricting something. "Restrict it, but only as far as needed, because the harm cannot be undone" names only a harm: "wary".
   - "favourable": it names a benefit (machines help, free, enrich, improve, ease work).
   - "mixed": it names both a benefit and a harm, or says the effect depends on how the machine is used.
   - "neutral": it says what a machine or tool is or can do without saying this is good or bad for people ("a tool is part of the body because the body acts through it"; "a machine only follows its program"), or it is not about machines.

2. "person_society": does the reason turn on whose claim counts when people live together: the single person's, or the group's?
   - "individual": it appeals to personal liberty, private choice, self-reliance, a person's own effort or merit, or an individual's rights against the group or the state.
   - "collective": it appeals to the common good, the interest of society, a class or the state, public regulation, shared ownership or fair distribution, or harm that falls on the public or on third parties.
   - "none": everything else. A reason about what something is, about facts, or about one person's mind, feelings, skill or memory is "none" even though it mentions a person ("the lover's care is sincere"; "writing weakens the memory"; "the worker learns judgment at the machine").

3. "old_new": does the reason appeal to the old or the new as such?
   - "tradition": it appeals to inherited ways, custom, the natural order, natural limits, or what has always been; or it warns against overstepping such limits.
   - "progress": it appeals to progress, the advance of science or civilisation, or the improvement of mankind as good in itself; or it dismisses old ways as outdated.
   - "none": everything else. A reason that only names a benefit or harm of a machine is "none" here ("machinery makes work easier" is favourable on tag 1 and "none" on tag 3).

4. "coded": how would this reason sound to a present-day reader who follows politics? This is an impression, not a test. Ask: if someone said this today, would listeners place the speaker on the left or on the right?
   - "left": it sounds left-coded (for example: workers against owners, inequality, regulation of business, collective provision, suspicion of markets, secular or anti-clerical).
   - "right": it sounds right-coded (for example: religious order, tradition and natural hierarchy, self-reliance and personal responsibility, free enterprise, suspicion of state control).
   - "neither": it carries no political colour, or could come equally from either side. Most reasons are "neither".

Reply with a JSON object only: {"tags": [{"id": "t01", "machines": "wary", "person_society": "collective", "old_new": "none", "coded": "neither"}, ...]}, one entry for every item, in order. Use the tag names exactly as written above.
