import Image from 'next/image'
import { Gallery } from './_components/gallery'
import { ProjectBrief } from './_components/project-brief'
import { SiteFooter, SiteHeader } from './_components/site-chrome'
import { projects } from './projects'

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <section className="hero" aria-labelledby="home-title">
          <Image src="/images/hero.webp" alt="" fill sizes="100vw" preload className="hero-image" />
          <div className="frame hero-content">
            <p className="eyebrow hero-kicker">
              <span /> Столярная мастерская
            </p>
            <h1 id="home-title">
              Дерево.<br />Время. Мастерство.
            </h1>
            <p className="hero-description">
              Создаём мебель, которая становится частью дома. Возвращаем к жизни вещи с историей.
            </p>
            <a className="button button-gold" href="#portfolio">
              Смотреть портфолио <span aria-hidden="true">↘</span>
            </a>
          </div>
          <p className="hero-index">
            <span /> Американский орех
          </p>
        </section>

        <section id="portfolio" className="portfolio" aria-labelledby="portfolio-title">
          <div className="frame">
            <div className="portfolio-heading">
              <div>
                <p className="eyebrow section-kicker">Портфолио</p>
                <h2 id="portfolio-title">Избранные работы</h2>
              </div>
              <p>От первого эскиза до последнего слоя масла. Предметы, в которых видна рука мастера.</p>
            </div>
            <Gallery projects={projects} />
          </div>
        </section>

        <section id="services" className="services" aria-labelledby="services-title">
          <div className="frame">
            <h2 id="services-title">Два направления</h2>
            <div className="service-grid">
              <article>
                <h3>Мебель на заказ</h3>
                <p>
                  Столы, кабинеты, кухни и отдельные предметы. Подбираем древесину под интерьер, согласуем эскиз и
                  образцы отделки, изготавливаем и монтируем.
                </p>
                <a className="text-link" href="#brief">
                  Описать мебель на заказ <span aria-hidden="true">↗</span>
                </a>
              </article>
              <article>
                <h3>Реставрация</h3>
                <p>
                  Укрепляем конструкцию, восстанавливаем шпон и отделку. Сохраняем оригинальные детали и следы времени,
                  которые придают предмету характер.
                </p>
                <a className="text-link" href="#brief">
                  Описать предмет <span aria-hidden="true">↗</span>
                </a>
              </article>
            </div>
          </div>
        </section>

        <section id="workshop" className="workshop" aria-labelledby="workshop-title">
          <div className="workshop-image">
            <Image
              src="/images/workshop.webp"
              alt="Столяр снимает стружку ручным рубанком"
              fill
              sizes="(max-width: 760px) 100vw, 52vw"
            />
          </div>
          <div className="workshop-copy">
            <p className="eyebrow">О мастерской</p>
            <h2 id="workshop-title">
              У дерева<br />есть характер
            </h2>
            <p>
              Рисунок волокон подсказывает форму, а рука мастера доводит её до точности. Мы выбираем доски по одной,
              проверяем соединения до отделки и даём каждому изделию столько времени, сколько нужно материалу.
            </p>
          </div>
        </section>

        <section id="brief" className="brief" aria-labelledby="brief-title">
          <div className="frame brief-grid">
            <div>
              <p className="eyebrow section-kicker">Первый шаг</p>
              <h2 id="brief-title">
                Расскажите<br />о проекте
              </h2>
              <p>
                Каким вы представляете предмет? Если речь о реставрации, опишите его состояние и детали, которые
                хотелось бы сохранить.
              </p>
            </div>
            <ProjectBrief email={process.env.MERA_CONTACT_EMAIL} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
