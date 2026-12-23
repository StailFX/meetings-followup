import { Button } from '@replica/ui';
import type { RefObject } from 'react';
import type { FollowupContext } from '../model/contextTypes';
import type { Question, QuestionStatus } from '../model/types';
import { Badge } from '../styles/badges.styles';
import { QuestionItem } from '../styles/questions.styles';
import { ItemFoot, ItemHeading, ItemTitle, MetaText } from '../styles/tasks.styles';
import { NavLink, SourceLink } from './NavigationLinks';
import { QuestionAnswerForm } from './QuestionAnswerForm';

type OpenQuestionItemProps = {
  question: Question;
  meetingLabel: string;
  isFocused: boolean;
  focusedQuestionRef: RefObject<HTMLLIElement>;
  isAnswering: boolean;
  answerDraft: string;
  isBusy: boolean;
  canToggle: boolean;
  canUseAgenda: boolean;
  context?: FollowupContext;
  onStartAnswer: () => void;
  onAnswerDraftChange: (value: string) => void;
  onCancelAnswer: () => void;
  onChangeStatus: (status: QuestionStatus, answer?: string) => void;
};

export function OpenQuestionItem({
  question,
  meetingLabel,
  isFocused,
  focusedQuestionRef,
  isAnswering,
  answerDraft,
  isBusy,
  canToggle,
  canUseAgenda,
  context,
  onStartAnswer,
  onAnswerDraftChange,
  onCancelAnswer,
  onChangeStatus,
}: OpenQuestionItemProps) {
  return (
    <QuestionItem
      ref={isFocused ? focusedQuestionRef : undefined}
      data-focused={isFocused ? 'true' : undefined}
      $focused={isFocused}
    >
      <ItemHeading>
        <ItemTitle>{question.text}</ItemTitle>
        <Badge $tone="wait">Открыт</Badge>
      </ItemHeading>
      <MetaText>Встреча: {meetingLabel}</MetaText>
      {isAnswering && (
        <QuestionAnswerForm
          value={answerDraft}
          disabled={isBusy}
          onChange={onAnswerDraftChange}
          onSubmit={() => onChangeStatus('closed', answerDraft)}
          onCancel={onCancelAnswer}
        />
      )}
      <ItemFoot>
        {canToggle && !isAnswering && (
          <>
            <Button
              type="button"
              className="rf-button"
              disabled={isBusy}
              aria-label={`Закрыть вопрос: ${question.text}`}
              onClick={() => onChangeStatus('closed')}
            >
              Закрыть
            </Button>
            <Button
              type="button"
              className="rf-button"
              variant="ghost"
              size="sm"
              disabled={isBusy}
              onClick={onStartAnswer}
            >
              С ответом
            </Button>
          </>
        )}
        <SourceLink record={question} context={context} />
        {canUseAgenda && context?.navigate && (
          <NavLink path={`/agendas/new?questionId=${encodeURIComponent(question.id)}`} context={context}>
            В повестку
          </NavLink>
        )}
      </ItemFoot>
    </QuestionItem>
  );
}
