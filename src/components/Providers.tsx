"use client";
import { MotionConfig } from "framer-motion";

/** reducedMotion="user": якщо в ОС увімкнено «зменшити рух», framer-motion вимикає переміщення, лишаючи плавну появу. */
export default function Providers({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
