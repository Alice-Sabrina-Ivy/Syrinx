// MicOff.jsx — in the place of a screen that needs the microphone, while it is off. The visit stands where it was.
import { SHELL } from "../text.js";
import { Mic } from "./icons.jsx";
import { Button, Screen } from "./Screen.jsx";

export const MicOff = ({ onStartListening }) => (
  <Screen heading={SHELL.micOff} line={SHELL.micOffLine} foot={<Button go onClick={onStartListening} data-training-mic=""><Mic />{SHELL.micOn}</Button>} />
);
