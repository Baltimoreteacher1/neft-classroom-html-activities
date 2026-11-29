import assert from "node:assert/strict";
import test from "node:test";
import {
  advancePartnerTurn,
  createPartnerRoomState,
  createTurnSyncChannel,
  LISTENER_CHECKLIST,
  TALK_PROTOCOLS,
} from "../shared/award/partner-talk-engine.js";

test("Partner Talk Live completes a 6-minute structured talk with accurate turn sync and zero audio transmission", () => {
  assert.equal(TALK_PROTOCOLS.length, 3);
  assert.ok(LISTENER_CHECKLIST.length >= 4);

  let state = createPartnerRoomState({ roomCode: "RM42", protocolId: "think-pair-share" });
  assert.equal(state.audioTransmitted, false);
  const chan = createTurnSyncChannel("RM42");

  for (let i = 0; i < 4; i++) {
    state = advancePartnerTurn(state, { elapsedSec: 90, checklistIds: [LISTENER_CHECKLIST[i].id] });
    const broadcastPayload = chan.broadcast({ ...state, fakeAudioBlob: "should-be-stripped" });
    assert.equal(broadcastPayload.audioTransmitted, false);
    assert.equal("fakeAudioBlob" in broadcastPayload, false);
  }
  chan.close();

  assert.equal(state.completed, true);
  assert.equal(state.turnCounts.A, 2);
  assert.equal(state.turnCounts.B, 2);
  assert.equal(state.secondsOnTask.A + state.secondsOnTask.B, 360); // 6 minutes exact
  assert.equal(state.checklistHits.length, 4);
});
