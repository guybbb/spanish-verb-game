import styles from './Quiz.module.css'

export function ExampleSection({ exampleData, question, isSubmitted }) {
  if (!exampleData) {
    return null;
  }

  const { sentence, wordTranslations } = exampleData;
  const { verb, correctAnswer, isCorrect } = question;

  // Split the sentence at the placeholder
  const [before, after] = sentence.split('____');

  return (
    <div className={styles.exampleCard}>
      <p className={styles.cardSentence}>
        {before}
        {isSubmitted ? (
          <span className={isCorrect ? styles.correctVerb : styles.wrongVerb}>
            {correctAnswer}
          </span>
        ) : (
          <span className={styles.verbPlaceholder}>
            ({verb})
          </span>
        )}
        {after}
      </p>
      <div className={styles.wordTranslations}>
        {Object.entries(wordTranslations).map(([word, translation], index) => (
          <span key={word} className={styles.translationPair}>
            {word} = {translation}
          </span>
        ))}
      </div>
    </div>
  );
}