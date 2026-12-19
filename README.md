# DEAD RUN

Atirador de portões com multidão, em clima cyberpunk zumbi. Deslize, junte aliados, melhore a arma e segure a horda.

- **Esquerda:** portões +1, mais gente atirando
- **Meio:** a horda
- **Direita:** cargas para destruir e ganhar uma arma melhor

**Tecnologia:** Three.js + TypeScript, no navegador. **Versão:** 0.3.0, protótipo.

## Rodar
Com Node.js instalado:
```
npm install
npm run dev       joga e atualiza ao salvar
npm test          testes das regras
npm run balance   mede a dificuldade com robôs
npm run build     gera dist/index.html, um arquivo só
```

## APK de teste para Android
A cada envio para a `main`, o GitHub monta o APK (arquivo `.github/workflows/android.yml`).
Baixe em **Actions → APK de teste → execução mais recente → Artifacts → DeadRun-apk**. É preciso estar logado no GitHub.
O arquivo vem em um `.zip`; dentro está o `DeadRun.apk`. Serve para teste, não para a Play Store.

## Onde mexer
- Dificuldade, armas e faixas: `src/config.ts`
- Cores: `src/art/palette.ts`
- Personagens: `Tools/models` (veja o README de lá)

Documentos em `Documentation/`: comece pelo `GDD.md`.
