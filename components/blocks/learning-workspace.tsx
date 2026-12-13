"use client";

import { useState } from "react";
import { LessonOutline } from "../motion/lesson-outline";
import { CodeExercise } from "../motion/code-exercise";

const lessons = [
  {
    id: "digits",
    title: "Символы и классы",
    instruction: "Примите только одну цифру.",
    initialSource: "[0-9]",
    initialInput: "7",
    tests: [
      { input: "7", expected: true },
      { input: "42", expected: false },
    ],
  },
  {
    id: "repeat",
    title: "Повторения в шаблоне",
    instruction: "Примите UI- и одну или несколько цифр.",
    initialSource: "^UI-[0-9]$",
    initialInput: "UI-42",
    tests: [
      { input: "UI-42", expected: true },
      { input: "UI-", expected: false },
    ],
  },
];

export default function LearningWorkspace() {
  const [current, select] = useState(lessons[0].id);
  const lesson = lessons.find((item) => item.id === current) ?? lessons[0];
  return (
    <div className="grid items-start gap-4 md:grid-cols-[1fr_2fr]">
      <LessonOutline
        items={lessons}
        currentId={lesson.id}
        onCurrentChange={select}
        onResume={select}
        className="w-full"
      />
      <CodeExercise
        title={lesson.title}
        instruction={lesson.instruction}
        tests={lesson.tests}
        initialSource={lesson.initialSource}
        initialInput={lesson.initialInput}
        draftKey={"takt:lesson:" + lesson.id}
        className="w-full"
      />
    </div>
  );
}
