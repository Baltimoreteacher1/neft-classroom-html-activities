VAR firstCheck = ""

-> start

=== start ===
Leo: The wax on the plinth felt warm. Does that prove the lantern was lit here?
* [Ask how conservation uses the wax first.]
    ~ firstCheck = "process"
    -> ask_process
* [Compare the crescent with the conservation sample first.]
    ~ firstCheck = "sample"
    -> compare_sample

=== ask_process ===
Maya: The conservator says the low-heat wax seals a temporary wrap around the shade.
Zara: That gives us a possible source, but we should compare the sample.
-> compare_sample

=== compare_sample ===
{ firstCheck == "sample":
    Maya: The crescent and the conservation sample have the same shape and color.
- else:
    Leo: The conservator's explanation gives us another source to compare with the warm crescent.
}
Zara: Which claim fits this evidence and keeps its limits clear?
* [The match supports wax transfer from the safety wrap; it does not show who moved the lantern.]
    -> supported
* [The match proves the archivist lit and stole the lantern.]
    -> overclaim

=== overclaim ===
Maya: A matching sample can explain where the wax came from, but it cannot identify who moved the lantern.
Zara: Try again. Use the sample as evidence and say what it cannot prove.
-> compare_sample

=== supported ===
Zara: That explanation connects the matching wax to the wrap and keeps the unanswered question open.
-> END
