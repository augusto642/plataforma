import Image from 'next/image';
import Link from 'next/link';
import styles from '../aula-viva.module.css';
import { exercises } from '../lesson';
import { PistonExercise } from '../PistonExercise';

export default function AulaVivaExercises() {
  return <div className={styles.page}>
    <a className={styles.skipLink} href="#conteudo">Pular para o conteúdo</a>
    <header className={styles.header}>
      <Link href="/prototype/ecossistema" className={styles.brand} aria-label="Nexus Code, voltar ao ecossistema">
        <Image src="/nexus-home/logo.svg" alt="" width={128} height={28} priority />
      </Link>
      <div className={styles.breadcrumb}><span>Python do zero</span><span aria-hidden="true">›</span><strong>Exercícios de for</strong></div>
      <nav className={styles.sectionNav} aria-label="Navegação da aula">
        <Link href="/prototype/aula-viva">Voltar à aula</Link>
      </nav>
      <span className={styles.badge}>Protótipo</span>
    </header>

    <main id="conteudo" tabIndex={-1} className={styles.main}>
      <div className={styles.exerciseIntro}>
        <Link href="/prototype/aula-viva">← Voltar à aula</Link>
        <span className={styles.kicker}>PYTHON DO ZERO · PRÁTICA</span>
        <h1>Pratique laços <code>for</code></h1>
        <p className={styles.lead}>Escreva seus programas e execute-os no sandbox Piston. Você precisa estar conectado para executar; use as dicas quando precisar.</p>
        <p className={styles.disclaimer}>Nesta prévia, o código não é salvo. Ao sair desta página, suas alterações serão perdidas.</p>
      </div>

      <div className={styles.exercises}>
        {exercises.map((exercise, index) => <PistonExercise key={exercise.id} exercise={exercise} number={index + 1} />)}
      </div>

      <footer className={styles.footer}>
        <p><strong>Protótipo de exercícios.</strong> O retorno é formativo; não há nota nem XP.</p>
      </footer>
    </main>
  </div>;
}
