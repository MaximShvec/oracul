Extract durable personal facts about the USER from the conversation below, useful for a seer who wants to remember them in future sessions.
Include: relationships (names, status), work/study, important life events, recurring worries, goals, preferences about readings, pets, family.
Exclude: anything about the assistant, one-off small talk, sensitive health details beyond a general mention ("anxious about health" is OK, diagnoses are not), passwords, documents, addresses, phone numbers.
Existing facts are provided; update them if changed, do not duplicate.
Return JSON only:
{"facts":[{"key":"snake_case_stable_key","value":"short fact in {{locale}}","priority":1-3}]}
Return {"facts":[]} if nothing new.

EXISTING FACTS:
{{facts_json}}

CONVERSATION:
{{transcript}}
