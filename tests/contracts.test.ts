import { describe, expect, it } from "vitest";
import {
  essayFeedbackResponseSchema,
  sentenceLinkWorkshopResponseSchema,
  sentenceWorkshopResponseSchema
} from "../src/contracts.js";
import { validateSentenceLinkWorkshopResponse } from "../src/sentenceLinkWorkshop.js";
import { validateSentenceWorkshopResponse } from "../src/sentenceWorkshop.js";

const legacyResponse = {
  overallFeedback: "Your position is clear.",
  strengths: ["The claim is relevant."],
  areasToImprove: ["Add a specific explanation."],
  criterionFeedback: [{
    criterion: "Ideas and content",
    score: 3,
    maxScore: 5,
    assessment: "The idea is relevant.",
    evidence: "\"The claim\"",
    nextStep: "Explain why the claim matters.",
    exampleRevision: "The claim matters because ..."
  }],
  nextChallenge: "Add one explanation.",
  paragraphFeedback: [],
  needsReview: false
};

describe("essay feedback contract", () => {
  it("continues to accept responses without the additive evidence signal", () => {
    expect(essayFeedbackResponseSchema.parse(legacyResponse)).toEqual(legacyResponse);
  });

  describe("sentence workshop contract", () => {
    it("requires all four assessment dimensions", () => {
      const response = sentenceWorkshopResponseSchema.parse({
        sentenceIndex: 0,
        originalSentence: "The student revised the sentence.",
        dimensions: [
          { criterion: "Grammar", status: "clear", summary: "Clear", explanation: "No issue." },
          { criterion: "Sentence structure", status: "suggestion", summary: "Strong", explanation: "It is direct." },
          { criterion: "Punctuation", status: "clear", summary: "Clear", explanation: "Punctuation is correct." },
          { criterion: "Clarity and expression", status: "clear", summary: "Clear", explanation: "Meaning is easy to follow." }
        ],
        primaryIssue: "No major issue.",
        hint: "Read it aloud.",
        exampleRevision: "The student carefully revised the sentence.",
        revisionReady: false
      });
      expect(response.dimensions).toHaveLength(4);
    });
  });

  it("accepts sentence link workshop feedback", () => {
    const response = sentenceLinkWorkshopResponseSchema.parse({
      overallFeedback: "The ideas are related but the connection is abrupt.",
      focus: "Explain how the second idea follows from the first.",
      hint: "Look at the relationship between the final idea in sentence one and the opening of sentence two.",
      exampleRevision: "The first idea leads to the second because ...",
      revisionFeedback: "The connection is clearer now.",
      revisionReady: true
    });
    expect(response.revisionReady).toBe(true);
  });

  it("fills blank link guidance instead of failing when the links are already clear", () => {
    const response = validateSentenceLinkWorkshopResponse({
      overallFeedback: "These sentences already connect well.",
      focus: "Keep the clear order.",
      hint: " ",
      exampleRevision: "",
      revisionFeedback: "The revision links the ideas.",
      revisionReady: true
    }, {
      paragraph: "It rained. We stayed inside.",
      assignment: "Describe a day.",
      grade: 8,
      reviewedSentences: [{ position: 0, text: "It rained." }, { position: 1, text: "We stayed inside." }],
      assistanceLevel: "identify",
      revision: "It rained, so we stayed inside."
    });
    expect(response.exampleRevision).toBe("It rained, so we stayed inside.");
    expect(response.hint.trim()).not.toBe("");
  });

  it("fills a blank sentence example with the original sentence", () => {
    const sentence = "The rain stopped.";
    const response = validateSentenceWorkshopResponse({
      sentenceIndex: 0,
      originalSentence: sentence,
      dimensions: ["Grammar", "Sentence structure", "Punctuation", "Clarity and expression"]
        .map(criterion => ({ criterion, status: "clear", summary: "Clear.", explanation: "No change needed." })),
      primaryIssue: "None",
      hint: "",
      exampleRevision: "",
      revisionReady: false
    }, {
      paragraph: sentence, assignment: "Describe a day.", grade: 8,
      sentence, sentenceIndex: 0, sentenceCount: 1, assistanceLevel: "identify"
    });
    expect(response.exampleRevision).toBe(sentence);
  });

  it("accepts the optional confidence and evidence quality signal", () => {
    const response = essayFeedbackResponseSchema.parse({
      ...legacyResponse,
      criterionFeedback: [{
        ...legacyResponse.criterionFeedback[0],
        confidence: 0.85,
        evidenceQuality: "direct"
      }]
    });
    expect(response.criterionFeedback?.[0]).toMatchObject({
      confidence: 0.85,
      evidenceQuality: "direct"
    });
  });
});
