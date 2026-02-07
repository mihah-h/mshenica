import { Component, signal, computed, ElementRef, viewChild, afterNextRender, OnDestroy } from '@angular/core';
import { RouterOutlet } from '@angular/router';

interface Question {
  question: string;
  goodAnswer: string;
  badAnswer: string;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnDestroy {
  private readonly questions: Question[] = [
    { question: 'Ты меня любишь?', goodAnswer: 'Да, очень! 💕', badAnswer: 'Нет' },
    { question: 'Я тебя целую? 💋', goodAnswer: 'Да, целуй!', badAnswer: 'Не надо' },
    { question: 'Мы будем вместе всегда?', goodAnswer: 'Конечно, навсегда! 💖', badAnswer: 'Не знаю' },
    { question: 'Ты самая красивая?', goodAnswer: 'Да, самая-самая! ✨', badAnswer: 'Ну не знаю...' },
    { question: 'Ты счастлива со мной?', goodAnswer: 'Очень счастлива! 🌸', badAnswer: 'Как бы не так' },
    { question: 'Поцелуемся? 😘', goodAnswer: 'Да!', badAnswer: 'Ни за что' },
    { question: 'Я твой самый лучший?', goodAnswer: 'Да, самый лучший! 💗', badAnswer: 'Есть получше' },
    { question: 'Обнимемся? 🤗', goodAnswer: 'Обязательно!', badAnswer: 'Отстань' },
  ];

  readonly currentIndex = signal(0);
  readonly finished = signal(false);

  readonly runawayTranslateX = signal(0);
  readonly runawayTranslateY = signal(0);
  readonly wrongAnswerMessage = signal<string | null>(null);

  readonly currentQuestion = computed(() => this.questions[this.currentIndex()]);
  readonly isLastQuestion = computed(() => this.currentIndex() >= this.questions.length - 1);
  readonly totalQuestions = this.questions.length;

  private runawayBtnRef = viewChild<ElementRef<HTMLElement>>('runawayBtn');

  private readonly runAwayRadius = 95;
  private readonly runAwayStrength = 38;
  private targetTx = 0;
  private targetTy = 0;
  private currentTx = 0;
  private currentTy = 0;
  private rafId: number | null = null;
  private readonly lerpFactor = 0.35;
  private readonly maxTranslateX = 160;
  private readonly maxTranslateY = 120;
  private messageTimeout: ReturnType<typeof setTimeout> | null = null;
  private readonly wrongMessages = [
    'Маша, это не та кнопка! 💕',
    'Попробуй другую, Машенька! 😊',
    'Не та! Нажми на розовую, Маша 💖',
    'Упс, эта убегает! 😄',
  ];

  constructor() {
    afterNextRender(() => {
      this.resetRunawayPosition();
      this.startAnimationLoop();
    });
  }

  pickGood(): void {
    this.wrongAnswerMessage.set(null);
    if (this.messageTimeout) {
      clearTimeout(this.messageTimeout);
      this.messageTimeout = null;
    }
    if (this.isLastQuestion()) {
      this.finished.set(true);
    } else {
      this.currentIndex.update(i => i + 1);
      this.resetRunawayPosition();
    }
  }

  private resetRunawayPosition(): void {
    this.targetTx = 0;
    this.targetTy = 0;
    this.currentTx = 0;
    this.currentTy = 0;
    this.runawayTranslateX.set(0);
    this.runawayTranslateY.set(0);
  }

  private startAnimationLoop(): void {
    const loop = () => {
      if (this.finished()) {
        this.rafId = requestAnimationFrame(loop);
        return;
      }
      this.targetTx *= 0.997;
      this.targetTy *= 0.997;
      this.currentTx += (this.targetTx - this.currentTx) * this.lerpFactor;
      this.currentTy += (this.targetTy - this.currentTy) * this.lerpFactor;
      this.runawayTranslateX.set(this.currentTx);
      this.runawayTranslateY.set(this.currentTy);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  onPointerMove(event: MouseEvent | TouchEvent): void {
    const btn = this.runawayBtnRef()?.nativeElement;
    if (!btn) return;

    const btnRect = btn.getBoundingClientRect();
    const btnCenterX = btnRect.left + btnRect.width / 2;
    const btnCenterY = btnRect.top + btnRect.height / 2;

    const clientX = 'touches' in event ? event.touches[0]?.clientX ?? event.changedTouches[0]?.clientX : event.clientX;
    const clientY = 'touches' in event ? event.touches[0]?.clientY ?? event.changedTouches[0]?.clientY : event.clientY;
    if (clientX == null || clientY == null) return;

    const dx = clientX - btnCenterX;
    const dy = clientY - btnCenterY;
    const distance = Math.hypot(dx, dy);

    if (distance < this.runAwayRadius && distance > 4) {
      const norm = distance || 1;
      let awayX = (dx / norm) * this.runAwayStrength;
      const awayY = (dy / norm) * this.runAwayStrength;
      if (this.targetTx + awayX > 0) awayX = -this.targetTx;
      this.targetTx = Math.max(-this.maxTranslateX, Math.min(0, this.targetTx + awayX));
      this.targetTy = Math.max(-this.maxTranslateY, Math.min(this.maxTranslateY, this.targetTy + awayY));
    }
  }

  onRunawayTap(): void {
    if (this.messageTimeout) clearTimeout(this.messageTimeout);
    const msg = this.wrongMessages[Math.floor(Math.random() * this.wrongMessages.length)];
    this.wrongAnswerMessage.set(msg);
    this.messageTimeout = setTimeout(() => {
      this.wrongAnswerMessage.set(null);
      this.messageTimeout = null;
    }, 2600);
    this.targetTx = Math.max(-this.maxTranslateX, this.currentTx - 85);
    this.targetTy = this.currentTy - 40;
  }

  restart(): void {
    this.currentIndex.set(0);
    this.finished.set(false);
    this.resetRunawayPosition();
  }

  ngOnDestroy(): void {
    if (this.rafId != null) {
      cancelAnimationFrame(this.rafId);
    }
  }
}
