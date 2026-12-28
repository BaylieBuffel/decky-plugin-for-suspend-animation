import { definePlugin } from "@decky/api";
import {
  ButtonItem,
  Field,
  PanelSection,
  PanelSectionRow,
  SliderField,
  staticClasses,
  ToggleField,
} from "@decky/ui";
import { type FC, useEffect, useReducer } from "react";
import { FaMoon } from "react-icons/fa";
import { Controller } from "./controller";

const formatLength = (ms: number | null) =>
  ms === null ? "Steam default" : `${(ms / 1000).toFixed(1)} s`;

const Content: FC<{ controller: Controller }> = ({ controller }) => {
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    const unsubscribe = controller.subscribe(rerender);
    void controller.refresh();
    return unsubscribe;
  }, [controller]);

  const { settings, durations, status } = controller;
  const longest = Math.max(durations.normal ?? 0, durations.throbber ?? 0);
  const cutOff = longest + settings.extraMs > settings.maxSeconds * 1000;

  return (
    <>
      <PanelSection>
        {status === "unsupported" && (
          <PanelSectionRow>
            <Field
              label="Not active"
              description="This Steam version handles sleep differently. Sleep works as normal."
            />
          </PanelSectionRow>
        )}
        <PanelSectionRow>
          <ToggleField
            label="Play full animation"
            description="Wait for the suspend animation to finish before sleeping"
            checked={settings.enabled}
            onChange={(enabled) => controller.update({ enabled })}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <SliderField
            label="Extra time"
            description="Raise this if the very end is still cut off"
            value={settings.extraMs}
            min={0}
            max={3000}
            step={100}
            showValue
            valueSuffix=" ms"
            disabled={!settings.enabled}
            onChange={(extraMs) => controller.update({ extraMs })}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <SliderField
            label="Longest wait"
            description={
              cutOff ? "Your animation is longer than this and will be cut off" : undefined
            }
            value={settings.maxSeconds}
            min={5}
            max={120}
            step={5}
            showValue
            valueSuffix=" s"
            disabled={!settings.enabled}
            onChange={(maxSeconds) => controller.update({ maxSeconds })}
          />
        </PanelSectionRow>
      </PanelSection>
      <PanelSection title="Detected animations">
        <PanelSectionRow>
          <Field label="Suspend">{formatLength(durations.normal)}</Field>
        </PanelSectionRow>
        <PanelSectionRow>
          <Field label="Suspend after spinner">{formatLength(durations.throbber)}</Field>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={() => void controller.refresh()}>
            Check again
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>
    </>
  );
};

export default definePlugin(() => {
  const controller = new Controller();
  controller.start();

  return {
    name: "Full Suspend Animation",
    titleView: <div className={staticClasses.Title}>Full Suspend Animation</div>,
    content: <Content controller={controller} />,
    icon: <FaMoon />,
    onDismount: () => controller.stop(),
  };
});
