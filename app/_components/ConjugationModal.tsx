"use client";

import { useRef, useEffect } from "react";
import { verbos } from "verbos";
import type { Verbo, Forms, ImperativoForms } from "verbos";
import styles from "./ConjugationModal.module.css";

interface ConjugationModalProps {
  verb: string;
  onClose: () => void;
}

export function ConjugationModal({ verb, onClose }: ConjugationModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const verbData = verbos().find(v => v.infinitivo === verb);
  
  // Handle click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [onClose]);
  
  // Handle escape key to close
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);
  
  if (!verbData) {
    return null;
  }
  
  // Render a conjugation table for a specific tense
  const renderConjugationTable = (title: string, forms: Forms) => (
    <div className={styles.conjugationTable}>
      <h3 className={styles.tenseTitle}>{title}</h3>
      <table>
        <tbody>
          <tr>
            <td className={styles.person}>yo</td>
            <td className={styles.conjugation}>{forms.yo}</td>
          </tr>
          <tr>
            <td className={styles.person}>tú</td>
            <td className={styles.conjugation}>{forms.tu}</td>
          </tr>
          <tr>
            <td className={styles.person}>él/ella/usted</td>
            <td className={styles.conjugation}>{forms.ud}</td>
          </tr>
          <tr>
            <td className={styles.person}>nosotros</td>
            <td className={styles.conjugation}>{forms.nosotros}</td>
          </tr>
          <tr>
            <td className={styles.person}>vosotros</td>
            <td className={styles.conjugation}>{forms.vosotros}</td>
          </tr>
          <tr>
            <td className={styles.person}>ellos/ellas/ustedes</td>
            <td className={styles.conjugation}>{forms.uds}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
  
  // Render imperativo table (which has a different structure)
  const renderImperativoTable = (title: string, forms: ImperativoForms) => (
    <div className={styles.conjugationTable}>
      <h3 className={styles.tenseTitle}>{title}</h3>
      <table>
        <tbody>
          <tr>
            <td className={styles.person}>tú</td>
            <td className={styles.conjugation}>{forms.tu}</td>
          </tr>
          <tr>
            <td className={styles.person}>usted</td>
            <td className={styles.conjugation}>{forms.ud}</td>
          </tr>
          <tr>
            <td className={styles.person}>nosotros</td>
            <td className={styles.conjugation}>-</td>
          </tr>
          <tr>
            <td className={styles.person}>vosotros</td>
            <td className={styles.conjugation}>{forms.vosotros}</td>
          </tr>
          <tr>
            <td className={styles.person}>ustedes</td>
            <td className={styles.conjugation}>{forms.uds}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
  
  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modalContent} ref={modalRef}>
        <button className={styles.closeButton} onClick={onClose} aria-label="Close">
          &times;
        </button>
        
        <div className={styles.modalHeader}>
          <h2 className={styles.verbTitle}>
            {verb} 
            <span className={styles.verbType}>
              ({verbData.regular ? 'regular' : 'irregular'} {verb.endsWith('ar') ? 'ar' : verb.endsWith('er') ? 'er' : 'ir'}-verb)
            </span>
          </h2>
          <p className={styles.translation}>{verbData.english.infinitivo}</p>
        </div>
        
        <div className={styles.verbBasics}>
          <div className={styles.basicForm}>
            <span className={styles.formLabel}>Infinitivo:</span>
            <span className={styles.formValue}>{verbData.infinitivo}</span>
          </div>
          <div className={styles.basicForm}>
            <span className={styles.formLabel}>Gerundio:</span>
            <span className={styles.formValue}>{verbData.gerundio}</span>
          </div>
          <div className={styles.basicForm}>
            <span className={styles.formLabel}>Participio:</span>
            <span className={styles.formValue}>{verbData.participioPasado}</span>
          </div>
        </div>
        
        <div className={styles.conjugationSection}>
          <h3 className={styles.sectionTitle}>Indicativo</h3>
          <div className={styles.tenseGroup}>
            {renderConjugationTable('Presente', verbData.indicativo.presente)}
            {renderConjugationTable('Pretérito', verbData.indicativo.preterito)}
            {renderConjugationTable('Imperfecto', verbData.indicativo.imperfecto)}
            {renderConjugationTable('Futuro', verbData.indicativo.futuro)}
            {renderConjugationTable('Condicional', verbData.indicativo.condicional)}
          </div>
          
          <div className={styles.tenseGroup}>
            {renderConjugationTable('Presente Perfecto', verbData.indicativo.presentePerfecto)}
            {renderConjugationTable('Pretérito Anterior', verbData.indicativo.preteritoAnterior)}
            {renderConjugationTable('Pluscuamperfecto', verbData.indicativo.pluscuamperfecto)}
            {renderConjugationTable('Futuro Perfecto', verbData.indicativo.futuroPerfecto)}
            {renderConjugationTable('Condicional Perfecto', verbData.indicativo.condicionalPerfecto)}
          </div>
        </div>
        
        <div className={styles.conjugationSection}>
          <h3 className={styles.sectionTitle}>Subjuntivo</h3>
          <div className={styles.tenseGroup}>
            {renderConjugationTable('Presente', verbData.subjuntivo.presente)}
            {renderConjugationTable('Imperfecto', verbData.subjuntivo.imperfecto)}
            {renderConjugationTable('Imperfecto (Alt)', verbData.subjuntivo.imperfectoAlt)}
            {renderConjugationTable('Futuro', verbData.subjuntivo.futuro)}
          </div>
          
          <div className={styles.tenseGroup}>
            {renderConjugationTable('Presente Perfecto', verbData.subjuntivo.presentePerfecto)}
            {renderConjugationTable('Pluscuamperfecto', verbData.subjuntivo.pluscuamperfecto)}
            {renderConjugationTable('Pluscuamperfecto (Alt)', verbData.subjuntivo.pluscuamperfectoAlt)}
            {renderConjugationTable('Futuro Perfecto', verbData.subjuntivo.futuroPerfecto)}
          </div>
        </div>
        
        <div className={styles.conjugationSection}>
          <h3 className={styles.sectionTitle}>Imperativo</h3>
          <div className={styles.tenseGroup}>
            {renderImperativoTable('Afirmativo', verbData.afirmativo)}
            {renderImperativoTable('Negativo', verbData.negativo)}
          </div>
        </div>
        
        {verbData.english.note && (
          <div className={styles.noteSection}>
            <h3 className={styles.sectionTitle}>Note</h3>
            <p>{verbData.english.note}</p>
          </div>
        )}
        
        <div className={styles.attribution}>
          Data source: {verbData.attribution}
        </div>
      </div>
    </div>
  );
} 