import { Button, Disclosure } from '@replica/ui';
import type { FollowupContext } from '../model/contextTypes';
import type { Question } from '../model/types';
import { Badge } from '../styles/badges.styles';
import { AnswerNote, QuestionItem } from '../styles/questions.styles';
import { ItemFoot, ItemHeading, ItemList, ItemTitle, MetaText } from '../styles/tasks.styles';
import { SourceLink } from './NavigationLinks';

type ClosedQuestionsDisclosureProps = {
  questions: readonly Question[];
  meetingTitles: ReadonlyMap<string, string>;
  busyQuestionId: string | null;
  context?: FollowupContext;
  canToggleQuestion: (question: Question) => boolean;
  onReopen: (question: Question) => void;
};

export function ClosedQuestionsDisclosure({
  questions,
  meetingTitles,
  busyQuestionId,
  context,
  canToggleQuestion,
  onReopen,
}: ClosedQuestionsDisclosureProps) {
  if (questions.length === 0) return null;

  return (
    <Disclosure className="rf-closed" summary={`Закрытые вопросы (${questions.length})`}>
      <ItemList>
        {questions.map((question) => (
          <QuestionItem key={question.id}>
            <ItemHeading>
              <ItemTitle>{question.text}</ItemTitle>
              <Badge $tone="done">Закрыт</Badge>
            </ItemHeading>
            <MetaText>
              Встреча:{' '}
              {question.meetingTitle || meetingTitles.get(question.meetingId) || question.meetingId}
            </MetaText>
            {question.answer && (
              <AnswerNote>
                <strong>Ответ:</strong> {question.answer}
              </AnswerNote>
            )}
            <ItemFoot>
              {canToggleQuestion(question) && (
                <Button
                  type="button"
                  className="rf-button"
                  variant="secondary"
                  disabled={busyQuestionId === question.id}
                  aria-label={`Открыть снова вопрос: ${question.text}`}
                  onClick={() => onReopen(question)}
                >
                  Открыть снова
                </Button>
              )}
              <SourceLink record={question} context={context} />
            </ItemFoot>
          </QuestionItem>
        ))}
      </ItemList>
    </Disclosure>
  );
}
