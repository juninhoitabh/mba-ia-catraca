import { randomInt } from "node:crypto";

export interface GatewayResponse {
  outcome: "approved" | "declined";
  delayMs: number;
}

export interface PaymentGateway {
  charge(cardNumber: string): GatewayResponse;
}

// The brief allows 2 to 5 s and 30 to 40 s; the slack covers the time to process the response.
const fastDelayMs = [2_000, 4_500] as const;
const slowDelayMs = [30_000, 39_000] as const;

export const simulatedGateway: PaymentGateway = {
  charge(cardNumber) {
    const ending = cardNumber.slice(-4);
    const [min, max] = ending === "0003" || ending === "0004" ? slowDelayMs : fastDelayMs;
    return {
      outcome: ending === "0001" || ending === "0003" ? "approved" : "declined",
      delayMs: randomInt(min, max + 1),
    };
  },
};
