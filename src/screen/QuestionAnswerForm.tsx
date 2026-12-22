import { Button, TextField } from '@replica/ui';
import { AnswerForm, AnswerFormActions } from '../styles/questions.styles';

type QuestionAnswerFormProps = {
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
};

export function QuestionAnswerForm({
  value,
  disabled,
  onChange,
  onSubmit,
  onCancel,
}: QuestionAnswerFormProps) {
  return (
    <AnswerForm
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <TextField
        label="Ответ или итог решения"
        placeholder="Например, перенесли запуск на 25 декабря"
        maxLength={2000}
        disabled={disabled}
        value={value}
        onValueChange={onChange}
      />
      <AnswerFormActions>
        <Button type="submit" className="rf-button" size="sm" disabled={disabled}>
          Сохранить и закрыть
        </Button>
        <Button
          type="button"
          className="rf-button"
          variant="secondary"
          size="sm"
          disabled={disabled}
          onClick={onCancel}
        >
          Отмена
        </Button>
      </AnswerFormActions>
    </AnswerForm>
  );
}
