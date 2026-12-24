/** Process diagrams people upload keep who does what. */
import { expect, test } from "bun:test";

import { readBpmn } from "@/lib/import/diagram";

test("a BPMN file with several pools and no lanes keeps every pool", () => {
  const sheets = readBpmn(`<definitions>
    <collaboration>
      <participant id="p1" name="Supplier" processRef="a"/>
      <participant id="p2" name="Accounts payable" processRef="b"/>
    </collaboration>
    <process id="a"><task id="t1" name="Send the invoice"/></process>
    <process id="b"><task id="t2" name="Key the invoice"/></process>
    <messageFlow id="m" sourceRef="t1" targetRef="t2"/>
  </definitions>`);
  const row = (text: string) =>
    sheets[0]!.rows.find((r) => r.some((c) => c.includes(text)))!.join("|");
  expect(row("Send the invoice")).toContain("Supplier");
  expect(row("Key the invoice")).toContain("Accounts payable");
});
