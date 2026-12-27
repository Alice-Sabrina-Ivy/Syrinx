// pitchScale.js — which scale of pitch the charts and meters draw on: the
// normal one, or the extended one of Settings' "Extended pitch range"
// (utils/pitchRangeSetting.js). App provides it; every chart and meter asks
// here, so none has a choice of its own. -> one of PITCH_SCALES (utils/pitchAxis.js)

import { createContext, useContext } from "react";
import { PITCH_SCALES } from "../utils/pitchAxis";

export const PitchScale = createContext(PITCH_SCALES.normal);
export const usePitchScale = () => useContext(PitchScale);
