# 📅 Calendário Fiscal

Ferramenta web que gera as **obrigações fiscais e os vencimentos do mês** para cada empresa da carteira, de acordo com o regime tributário e o perfil dela.

**[▶ Abrir o Calendário](https://4rozzas.github.io/calendario-fiscal/)**: clique em **Carregar exemplo** para ver com quatro empresas fictícias.

## O que ele faz

**Cadastro e vencimentos**
- Cadastro das empresas com regime (MEI, Simples, Presumido ou Real), UF, folha, ICMS e ISS.
- Vencimentos **ajustados para dia útil**: antecipa ou prorroga conforme a regra de cada guia.
- Feriados nacionais, inclusive os móveis (Carnaval, Sexta-feira Santa, Corpus Christi).

**Acompanhamento**
- Calendário do mês com o número de vencimentos por dia, em cores: atrasado, vence em até 3 dias, a vencer.
- Lista com a competência de cada obrigação e uma caixa para marcar como concluída.
- Filtro por empresa.
- Exportação **.ics** para Google Agenda, Outlook ou o calendário do celular.
- Os dados ficam salvos no próprio navegador (localStorage).

## Obrigações cobertas

| Perfil | Obrigações |
|---|---|
| MEI | DAS-MEI, DASN-SIMEI |
| Simples Nacional | PGDAS-D/DAS, DEFIS, ICMS-ST/DIFAL |
| Lucro Presumido e Real | PIS/COFINS, IRPJ/CSLL (trimestral ou estimativa), IRRF, DCTFWeb, EFD-Reinf, EFD-Contribuições, ECD, ECF |
| Com funcionários | Salários (5º dia útil), eSocial, FGTS Digital, INSS, 13º salário |
| ICMS e ISS | Guia e EFD ICMS/IPI, ISS, com o dia de vencimento configurável por empresa |

## Tecnologias

TypeScript e Vite, sem bibliotecas externas. Publicado com GitHub Pages via GitHub Actions.

## Rodar localmente

```bash
npm install
npm run dev
```

## Aviso

Os prazos seguem as regras gerais federais. Prazos estaduais e municipais variam conforme a legislação local e devem ser conferidos.

---
Feito por [Arthur Roza](https://www.linkedin.com/in/arthur-roza-658926380/).
