import * as Application from "expo-application";
import { Platform } from "react-native";
import { isGmailAvailable } from "./auth";

jest.mock("expo-application", () => ({ applicationId: "host.exp.exponent" }));
jest.mock("react-native", () => ({
  Platform: { OS: "android" },
}));

const app = Application as { applicationId: string | null };
const platform = Platform as { OS: string };

afterEach(() => {
  app.applicationId = "host.exp.exponent";
  platform.OS = "android";
});

test("Expo Go does not expose Gmail", () => {
  expect(isGmailAvailable()).toBe(false);
});

test("installed PaisaLens APK exposes Gmail controls without a startup module probe", () => {
  app.applicationId = "com.smriti.sethi95.paisalens";
  expect(isGmailAvailable()).toBe(true);
});

test("web does not expose Gmail", () => {
  app.applicationId = null;
  platform.OS = "web";
  expect(isGmailAvailable()).toBe(false);
});
