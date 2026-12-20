import { profile } from '@/data/profile'
import { fallbackLanguages, disciplines } from '@/data/skills'
import projects from 'virtual:github-projects'
import languages from 'virtual:github-languages'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import BlurFade from '@/components/ui/BlurFade'
import ContributionHeatmap from '@/components/profile/ContributionHeatmap'

export default function AboutPage() {
  useDocumentTitle('关于')
  return (
    <div className="max-w-[42rem]">
      <header className="pt-10 md:pt-16 mb-12">
        <svg
          className="h-14 md:h-16 w-auto mb-5 text-foreground/80"
          viewBox="0 0 172 64"
          fill="none"
          aria-hidden="true"
        >
          <path
            className="hello-stroke"
            pathLength="1"
            stroke="currentColor"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 41 C17 32 35 10 29 6 C23 2 14 31 9 54
               C16 39 25 27 32 30 C40 34 23 53 35 54
               C43 55 68 36 61 30 C54 24 38 48 49 53
               C63 60 87 24 88 10 C89 -3 78 8 72 25
               C66 42 66 55 75 54 C89 52 112 15 108 6
               C104 -2 94 17 90 34 C86 51 91 61 105 49
               C113 42 117 29 128 29 C114 26 104 53 117 54
               C132 55 141 26 129 29 C119 33 141 53 166 31"
          />
        </svg>
        <BlurFade duration={0.55} offset={4} blur="6px">
          <h1 className="text-3xl md:text-4xl font-bold mb-2">{profile.name}</h1>
          <p className="font-mono text-sm text-muted-foreground mb-5">{profile.role}</p>
        </BlurFade>
        <BlurFade delay={0.14} duration={0.55} offset={4} blur="4px">
          <p className="text-[15px] leading-[1.75] text-foreground/90">{profile.about}</p>
        </BlurFade>
      </header>

      {/* GitHub 年度贡献:构建期注入,悬停日期时在标题右侧显示单日摘要 */}
      <ContributionHeatmap />

      {/* 技能:语言(GitHub 代码量自动聚合)+ 方向(人工策展) */}
      <BlurFade inView>
        <section className="border-t border-border pt-8 mt-8">
          <h2 className="font-mono text-xs tracking-[0.08em] text-muted-foreground uppercase mb-4">
            技能 / Skills
          </h2>

          <div className="mb-6">
            <p className="font-mono text-xs text-muted-foreground tracking-[0.08em] mb-3">
              语言 · 按 GitHub 代码量
            </p>
            {languages.length > 0 ? (
              <>
                {/* 单色分段比例细线:明度随占比递减 */}
                <div className="flex h-[2px] w-full max-w-md gap-px mb-3" aria-hidden="true">
                  {languages.map((lang, i) => (
                    <div
                      key={lang.name}
                      className="bg-foreground"
                      style={{ width: `${lang.percent}%`, opacity: Math.max(1 - i * 0.18, 0.2) }}
                    />
                  ))}
                </div>
                <p className="font-mono text-sm leading-8">
                  {languages.map((lang, i) => (
                    <span key={lang.name} className="inline-block whitespace-nowrap">
                      {i > 0 && <span className="mx-2">·</span>}
                      {lang.name} {lang.percent}%
                    </span>
                  ))}
                </p>
              </>
            ) : (
              // GitHub 数据不可用时的兜底清单
              <p className="font-mono text-sm leading-8">{fallbackLanguages.join(' · ')}</p>
            )}
          </div>

          <div>
            <p className="font-mono text-xs text-muted-foreground tracking-[0.08em] mb-3">方向</p>
            <p className="font-mono text-sm leading-8">{disciplines.join(' · ')}</p>
          </div>
        </section>
      </BlurFade>

      {/* 项目:构建期注入的 GitHub 策展数据(src/data/projects.ts 维护名单) */}
      <BlurFade inView>
        <section className="border-t border-border pt-8 mt-8">
          <h2 className="font-mono text-xs tracking-[0.08em] text-muted-foreground uppercase mb-2">
            项目 / Projects
          </h2>
          <div className="divide-y divide-border/60">
            {projects.map((project) => (
              <div key={project.repo} className="py-5">
                <h3 className="text-lg font-semibold mb-1.5">
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline underline-offset-4"
                  >
                    {project.title}
                  </a>
                </h3>
                <p className="text-muted-foreground leading-7 mb-3">{project.description}</p>
                <p className="font-mono text-xs text-muted-foreground">
                  {[
                    project.language,
                    project.stars > 0 ? `★ ${project.stars}` : null,
                    project.pushedAt ? `更新于 ${project.pushedAt.slice(0, 7)}` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            ))}
          </div>
        </section>
      </BlurFade>
    </div>
  )
}
