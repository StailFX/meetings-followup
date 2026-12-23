import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { readQuestionIdParam } from '../model/navigationHelpers';

export function useQuestionInteraction(route: string | undefined) {
  const [answeringQuestionId, setAnsweringQuestionId] = useState<string | null>(null);
  const [answerDraft, setAnswerDraft] = useState('');
  const focusedQuestionId = readQuestionIdParam(route);
  const focusedQuestionRef = useRef<HTMLLIElement>(null);

  const startAnswer = useCallback((questionId: string) => {
    setAnsweringQuestionId(questionId);
    setAnswerDraft('');
  }, []);

  const clearAnswerDraft = useCallback(() => {
    setAnsweringQuestionId(null);
    setAnswerDraft('');
  }, []);

  return {
    answeringQuestionId,
    answerDraft,
    setAnswerDraft,
    startAnswer,
    clearAnswerDraft,
    focusedQuestionId,
    focusedQuestionRef,
  };
}

export function useFocusedQuestionScroll(
  focusedQuestionId: string | null,
  focusedQuestionRef: RefObject<HTMLLIElement>,
  loading: boolean,
  openQuestionsCount: number,
) {
  useEffect(() => {
    if (!focusedQuestionId || loading) return;
    focusedQuestionRef.current?.scrollIntoView?.({
      block: 'center',
      behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }, [focusedQuestionId, focusedQuestionRef, loading, openQuestionsCount]);
}
