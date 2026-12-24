import Choice from "../../components/Choice";
import Invitation from "../../components/Invitation";

/** The owner's own link: the same invitation with a choice of quality. Nothing leads here, and visits are not counted. */
export default function Master() {
  return (
    <>
      <Invitation quiet />
      <Choice />
    </>
  );
}
