import React from "react";
import { Composition } from "remotion";
import { ScorchShort } from "./scorch/Short";
import { TOTAL } from "./scorch/story";

export const RemotionRoot: React.FC = () => <Composition id="ScorchShort" component={ScorchShort} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />;
