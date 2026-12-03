import { questionsPart1 } from "./questionsPart1.js";
import { questionsPart2 } from "./questionsPart2.js";
import { questionsPart3 } from "./questionsPart3.js";
import { questionsPart4 } from "./questionsPart4.js";

export const allQuestions = [
  ...questionsPart1,
  ...questionsPart2,
  ...questionsPart3,
  ...questionsPart4,
];

const questionIds = new Set(allQuestions.map(({ id }) => id));
const questionStems = new Set(allQuestions.map(({ question }) => (
  typeof question === "string" ? question.trim().replace(/\s+/g, " ").toLocaleLowerCase("es") : ""
)));
const correctResponses = new Set(allQuestions.map(({ options, correctAnswer }) => (
  Array.isArray(options) && typeof options[correctAnswer] === "string"
    ? options[correctAnswer].trim().replace(/\s+/g, " ").toLocaleLowerCase("es")
    : ""
)));
const hasExpectedIds = allQuestions.every(({ id }, index) => id === index + 1);
const hasAllDifficultyLevels = [1, 2, 3, 4].every((level) => allQuestions.some((item) => item.level === level));
const hasValidQuestions = allQuestions.every((item) => (
  Number.isInteger(item.id)
  && typeof item.question === "string"
  && item.question.trim().length > 0
  && Array.isArray(item.options)
  && item.options.length === 4
  && new Set(item.options).size === 4
  && item.options.every((option) => typeof option === "string" && option.trim().length > 0)
  && Number.isInteger(item.correctAnswer)
  && item.correctAnswer >= 0
  && item.correctAnswer < item.options.length
  && typeof item.explanation === "string"
  && item.explanation.trim().length > 0
  && Number.isInteger(item.level)
  && item.level >= 1
  && item.level <= 4
  && typeof item.topic === "string"
  && item.topic.trim().length > 0
));

if (
  allQuestions.length !== 400
  || questionIds.size !== 400
  || questionStems.size !== 400
  || correctResponses.size !== 400
  || !hasExpectedIds
  || !hasAllDifficultyLevels
  || !hasValidQuestions
) {
  throw new Error("El banco debe tener 400 preguntas y respuestas distintas, niveles completos, campos válidos e IDs del 1 al 400.");
}
