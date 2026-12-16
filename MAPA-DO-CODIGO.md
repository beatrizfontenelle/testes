# Mapa do código (gerado por `node testes-automaticos/mapa.js`; não editar à mão)

Para que serve: achar em segundos onde mora cada mecânica antes de mexer. Primeiro a tabela das decisões (uma decisão, uma função), depois cada script seção por seção, com as linhas e as funções declaradas.
As seções do monitor ainda estão na ordem em que foram escritas (por versão), não por mecânica. A reorganização por mecânica é feita aos poucos, uma mecânica por commit, e este mapa acompanha sozinho.

## Onde mora cada decisão

| Script | Decisão | Função (linha) |
|---|---|---|
| monitor | Compra em Gemas: função central de lance, com a trava única de gasto | `agendarLance` (6601) |
| monitor | Compra de reforço do PvP | `reforcoComprar` (2138) |
| monitor | Compra feita por uma conta extra | `compraDaExtra` (6030) |
| monitor | Trava da revenda (estoque, freio e teto de 2 da mesma espécie por conta) | `travaRevenda` (1882), `contasCheiasDaEspecie` (1828) |
| monitor | Quem fica fora de uma compra comum (teto da espécie e conta escoando o estoque) | `foraDaCompraComum` (1881) |
| monitor | Freio de compras: o que passa em cada modo (tudo, erro grosseiro, shiny) | `freioBarra` (1809), `freioModo` (1804) |
| monitor | Aviso de saques acima dos depósitos (saúde do jogo) | `avisoSaqueMaior` (7246) |
| monitor | Item para revenda: travas de preço atrasado e do freio em erro grosseiro | `itemBarra` (4872), `regraItem` (4877) |
| monitor | Dia de boost do Passe: ordem de Shiny Boost à Twitch e até quando vale a Beast Ball | `twitchShiny` (8185), `fimDoBoostDaBeast` (8269), `cuidarDaBeast` (8270) |
| monitor | Trilha de shiny: teto da faixa (freio e teste do shiny de giro), caso forte e fatia do saldo | `simFaixaTeto` (6928), `shinyForte` (6929), `simDegrau` (6937) |
| monitor | Giro do shiny: classe da espécie, coeficientes (giro e mercado) e vaga em aberto (lento e teste) | `shinyGiro` (6948), `shinyLentoAberto` (6956), `giroTeste` (6946) |
| monitor | Conta escoando o estoque: quem entra na lista e quando sai (uma vez só, 10/12) | `escoarLigar` (1850), `escoarConferir` (1859), `estoqueDaConta` (1837) |
| monitor | Preço de um anúncio (preço único) | `precoUnico` (1245) |
| monitor | Correção do modelo de preço pelo mercado recente (por faixa de nível e potência, 16/12) | `v3DriftFatores` (1163), `v3DriftSeg` (1162), `v3DriftCalc` (1170) |
| monitor | Mudança de preço de anúncio (escada) | `ajustarPrecos` (5520), `mudarAuto` (5480), `mudarPreco` (5243) |
| monitor | Descida do shiny comprado para revenda | `descidaShiny` (5503) |
| monitor | Anúncio automático das compras das extras e quem sobe na vaga | `v3AnunciarComprasExtras` (6426), `quemSobeNaVaga` (6280) |
| monitor | Troca de caça e de pokemon ativo | `comandoHunt` (5800), `acharHunt` (5759), `trocarCaca` (5779), `trocarLutadorEHunt` (5791) |
| monitor | Valor de uma hunt para o conselheiro | `valorHunt` (8773), `effHunt` (8790) |
| monitor | Mensagem no Telegram (toda mensagem sai por aqui) | `enviar` (442) |
| monitor | Pergunta com botões de sim e não | `propor` (5155) |
| monitor | Comandos que ela manda pelo Telegram | `tgComando` (1496) |
| monitor | Relatório para o GitHub | `ghRelatorio` (2727), `baixarArquivoCom` (2757), `ghSubir` (2694) |
| monitor | Painel das 4 contas | `v3Painel` (7512) |
| monitor | Rotina da madrugada (saúde do jogo, wiki, faixas do PvP) | `v3NoiteComecar` (7254), `v3NoiteFase` (7263), `v3NoiteWiki` (7296) |
| monitor | Censo dos shiny do servidor | `censoComecar` (7207) |
| monitor | Lembretes da Loja: Pacote de Suprimentos e Passe Premium | `lembrarDaLoja` (8349), `avisoSuprimentos` (8330), `avisoPremium` (8341) |
| monitor | Site pokeidleguide.io a cada 2 dias: guias com as imagens, calculadoras só quando mudam, e Mercado | `guiasLer` (7413), `guiasMudancas` (7393), `guiasMensagem` (7407), `espelhoLer` (7479) |
| lives | Resgate automático de XP (Twitch e Kick) | `autoXp` (1930) |

## pokeidle-monitor.user.js (versão 2.123.0, 9211 linhas, 57 seções)

| Linhas | Seção | Funções declaradas |
|---|---|---|
| 1 a 54 | cabeçalho e começo do script | bombaTempo, setInterval, setTimeout, clearTimeout |
| 55 a 334 | CONFIGURAÇÃO | TELEGRAM_TOKEN, estoqueTetoPct, patGeral, geralMaxCompra, testeMaxCompra, resolverSistema, geralFeat, ajustarGeral, modeloGeral, preverGeral, semExtra, candidatoGeral, distShiny, sujasShiny, realShiny, pedirShinys, varrerShinys, contarShinys, recebeuShinyLista, pvpTimesLog, pvpParesLog, pvpPartidaEvento, pvpPartidaInteira, pvpHistoricoEvento, $, num, visivel, fmt |
| 335 a 365 | leitura da tela | lerChip, ler |
| 366 a 394 | bônus com hora para acabar | lerBoosts |
| 395 a 414 | esconde os avisos "CAPTURA REALIZADA" do Sniper (ele confunde as capturas da hunt com compras) | ehAvisoCaptura, esconderAvisos, observarAvisos |
| 415 a 548 | envio | importante, salvarPendentes, horaCurta, anotarFalha, falhasTexto, enviar, proximo, avisoLocal, comChatId, somMudoLigar, somMudoEstado, marcarClique, foiVoce, avisar |
| 549 a 580 | estado guardado (não repete aviso depois de recarregar) | agoraMs, rotuloFn, marcarTempo, tempoTexto, est, salvar, horasRestantes |
| 581 a 604 | Mercado (anúncios que o jogo já recebe; o script ponte repassa) | hora, precoTxt, descr, linha, dec, usd, emGemas, faixaNivel, semInfladas, quantil |
| 605 a 920 | vendas ao vivo (Histórico global do Mercado, com a ficha completa de cada pokemon vendido) | indexar, ehMarcado, nomeLimpo, nomesParecidos, mesmaFicha, marcarSalto, nomeItemDe, guardarVendaItem, medianaDe, precosItensAbrir, refItemDias, precoItemDia, guardarPrecosItens, medianasDoItem, sacrificioTeto, sacrificioOlhar, sacrificioChegou, sacrificioTexto, precosItensTexto, guardarVendasItens, guardarVenda, guardarVendaCoins, guardarVendasCoins, real, guardarVendas, pedirAoJogo, pedirHistorico, pedirLonga, textoCargaLonga, recebeuHistorico, grupoP, maisParecidas, resumoEspecie, proximaVitrine, pedirAnuncios, recebeuVitrine |
| 921 a 985 | IA (Claude pela API, com os créditos do plano Max) | mesAtual, gastoMes, iaLigada, avisoIa, sistemaIA, perguntarIA, perguntarIA1 |
| 986 a 1134 | comandos pelo Telegram (2.3.6) | semAcento, numBr, lerFicha, lerPedidoTexto, acharEspecie, taxaPokemon, liquido, liquidoItem, gemasTxt, lucroCurto, lucroOuPrejuizo, fichaTxt, dec3, pertoNivel, eleMesmo, corteAlto, semAltas, parecidasDe, compsItens, compsFaixa, xDe, ajustarModelo, modeloEspecie, confDe, basePreco |
| 1135 a 1748 | 2.11.37: modelo novo de preço (aprovado por ela em 19/11) | usarModeloNovo, arvoreNovo, v3DriftSeg, v3DriftFatores, v3DriftCalc, v3DriftTexto, preverNovo, preverNovoCru, fatorIvAtaque, basePrecoModelo, basePrecoModelo0, precoUnico, precoUnicoTxt, baixarModeloNovo, textoModeloNovo, responderPrecoCom, lerTopo, topoProximo, topoEvento, comprarAnuncio, pedirCompraAnuncio, ordemAberta, esperarChegada, ordemPaga, ordemDoPokemon, origemDaCompra, pedirLives, juntarAtivoEHunt, tgComando, naoEntendi, comandoColecao, interpretar, comandoAtrasado, tgPulso, tgSouEu, tgLer |
| 1749 a 1760 | relatório (o que aconteceu com cada candidato; não gera mensagem) | registrar, pctTxt |
| 1761 a 1969 | triagem: o óbvio vai direto para o lance; a dúvida vai para a IA | temSaldo, ehDeExtra, estoqueRevenda, folgaEstoque, lucroMinCoins, lucroMinimo, pessimistaMinimo, classeCompra, classeFinal, vagas, freioModo, freioShiny, freioErroPct, freioBarra, freioTexto, tetoEspecie, especieDoNome, contasCheiasDaEspecie, contasEscoando, estoqueDaConta, contaEscoou, escoarTexto, escoarLigar, escoarConferir, foraDaCompraComum, travaRevenda, classificar, fimMesPvp, valorDeSaida, vigiaManual, vigiaComprou, nomeVig, olharVigiaManual, comandoVigiar |
| 1970 a 2207 | Ordens de reforço do PvP (2.52.0, 2/12/2026; pedido dela de 1/12 17h03 e de 2/12 06h06) | forcaDaFicha, reforcoCfg, reforcoSalvar, reforcoPct, reforcoMil, timeDoPvp, reforcoSai, ivsTxt, golpeDaEspecie, ladoFisico, lutaDe, medirLuta, lutaEstimada, reforcoRivais, tipoBate, forcaContra, notaDoTime, reforcoMede, precoShiny, precoShinyTxt, reforcoValor, reforcoServe, reforcoGuardar, reforcoValorTime, reforcoDecide, reforcoFichaTxt, reforcoComprar, reforcoAgir, reforcoConferir, reforcoOlhar, reforcoChegou |
| 2208 a 2288 | varredura do Mercado para uma ordem: olha os anúncios que já estão lá, do mais caro para o mais barato, e manda UMA mensagem com as melhores opções | reforcoVarrer, mercadoLer, mercadoLinha, mercadoGravar, scoutPedir, scoutPagina, scoutOlhar, scoutEncerrar |
| 2289 a 2542 | comandos das ordens | reforcoTexto, comandoOrdem, precoDoMesmo, conferirCompra, despejo, papelIv, decidirComIa |
| 2543 a 2907 | arquivo para o Claude (2.3.8): tudo num .txt na pasta Downloads, no lugar das mensagens grandes no Telegram | recebeuCompletas, pedirCompletas, quando, limpar, baixarArquivo, mandarArquivoTelegram, ghChave, b64DeBytes, ghB64, ghUrl, ghShaDe, lerExtrasGitHub, lerEstadoExtras, guardarComprasExtras, lerSinaisDaExtra, textoDoHtml, lerPaginaTracker, lerTracker, resumoTracker, ghSubir, ghMenuChave, ghPartes, ghRelatorio, ghHoraDoHistorico, pedacoTela, baixarArquivoCom |
| 2908 a 3194 | 2.4: a conta inteira pela ponte 1.4, preço com 30 dias da Tabela do jogo, subida automática, Mochila e análise de 12 h | pedirTipos, recebeuTipos, montarCatalogo, lerConta, fichaDaConta, timeTexto, proximaBusca, buscarHistorico, ehDaBusca, regDe, responderPreco, coberturaDias, listaEspecie, especiesParaCarga, rodarCargaEspecie, textoCargaEspecie, mediaIngenua, precoPorCodigo, fmtCoins, mochilaTexto, nomeRota, salvarSubida, etapaPara, executar, irPara, pararSubida, conferirSubida |
| 3195 a 3325 | 2.4.4: olho nas capturas | salvarCap, minhaCaptura, acharFichas, pedirFichas, recebeuFichas, nomeCaptura, textoCaptura, paraAvaliar, avaliacaoDe, avaliarCapturasExtra, novaCandidata, olharCapturas, proximaCaptura, avaliarCaptura, conferirEsperaTime |
| 3326 a 3418 | Casa: fila do XP Share (3/12/2026; pedido dela às 06h43, decisões das 06h50 e 06h56) | casaFila, casaSubiu, casaNivelDe, casaPosto, casaEntrar, casaTitular, casaDecide, casaTick, casaPerguntar, casaTexto, comandoCasa |
| 3419 a 3447 | 2.5: destino de captura e compra: PvP (troca sozinho) ou anúncio (com a IA conferindo, sem ok) | nivelPvp, nivelArena, forcaAntiga, forcaEm, forcaPvp |
| 3448 a 3476 | 2.8.1: harmonia do time de PvP | multTipo, harmonia |
| 3477 a 3934 | 2.11.10: papel no PvP (pedido dela em 17/11) | papelPvp, tiposPvp, tipoPt, statsArena, NOME_TIPO_PT, harmoniaTexto, relatarMsg, lucroTxt, resultadoTxt, naFila, planoVenda, proximoPlano, planoVendaJa, publicarAnuncio, anunciarProposto, negarDepois, destino, carregarEspecies, npSoma, npScore, npNotaEspecie, npNotaLinha, npBase, notaDeNascimento, potencialNota, alcanceDe, autoPlace, anotarSinc, sincronizarTimes, timeTravado, travarTime, trocarPvp, compradoParaPvp, shinyDeRevenda, ehShinyDeRevenda, vendaDeRevenda, trocarPvpCom, filaAnuncio, entrarNaFila, sairDaFila, anunciarDaFila, autoAnunciar, depoisDaCompra, precoFragmento, comandoFragmento, exemploItem, compraItem |
| 3935 a 4077 | 2.7.6: medição das compras: o que o bot previu x o que vendeu de verdade | especieNv, viaDe, medirCompras, sinalG, tempoTxt, situacaoVia, viaLigada, avisarPausa, textoResultados, resumoParaIA |
| 4078 a 4145 | 2.6: revisão a cada 6 h: time de PvP e o que devia estar anunciado | revisar |
| 4146 a 4184 | 2.5: captura pelo evento do jogo ("capturado"; paraDepot falso = foi para a Coleção) | capturaEvento, olharPendentes |
| 4185 a 4218 | 2.5: sorteios (quantos participam) | familiaNoSorteio, sorteioEvento |
| 4219 a 4331 | 2.7: mensagem de comprador no chat de Trade (só avisa; responder fica com ela) | valoresDe, anotarNegociacao, negociacaoVendida, comercioEvento, textoDm, amigoEvento |
| 4332 a 4388 | 2.7: Depot vendido ao NPC (a cada 1 h e pelo botão da "coleção") | depotEvento, fichaCapturaDepot, ehLixo, venderDepot, limparColecao |
| 4389 a 4454 | 2.7: balanço das 23h | diaLocal, balancoDoDia |
| 4455 a 4558 | 2.7.1: ovos (Mystery Egg P2, P3, P4 e Shiny Egg) chocam sozinhos | ehOvo, chaveDeOvo, potDoValor, objetoDe, gravarPedidoOvo, modeloPorOvo, modeloAbrir, estoqueDeOvos, cuidarOvos |
| 4559 a 4858 | 2.7.2: ovo chocado, compra que não foi do bot, prêmios do PvP e marcos do dia | marco, nomeOvo, chaveOvo, potDoOvo, ovoColocado, chocadeiraMudou, ovoDe, nasceu, ovoEventoDireto, verNovosNaConta, objetosK, compradoEvento, compraChegou, destinoComBotao, ovosNaBolsa, pvpTier, pedirPvpMensal, pvpTabelaEvento, previsaoPvp, linhaPvpMensal, pvpVivo, pvpMensalEvento, comandoPvp |
| 4859 a 5042 | 2.5: itens com preço errado | saldoEmGemas, itemPreso, itemBarra, regraItem, estoqueCfg, tetoDoEstoque, mediaEmGemas, estoqueTem, estoqueEmLance, estoqueCompradoNoDia, estoqueFalta, estoqueNoResumo, estoqueNaLista, textoEstoques, recebeuResumoItens, normItem, refItem, recebeuItemMercado, taxaCoinsItens, textoTaxaCoins, refsItensTexto |
| 5043 a 5148 | 2.5: textos do jogo (Wiki, Novidades, telas): uma vez por dia | hashTxt, trechosDe, lerTextosJogo, comandoSubir, iniciarSubida, analisar |
| 5149 a 5326 | 2.4.1: vender pelo bot (sempre com o seu "ok"), avisar vendas com lucro, trocar hunt e pokemon pelo bot | perguntaAberta, propor, responderProposta, pedirOk, salvarPlanos, podeAnunciar, meusLidos, semListaTxt, meusAgora, acharAnuncio, nomeAnuncio, criarAnuncio, nomeDoAnuncio, recebeuCriado, conferirCancelado, formatoEditar, avisoPreco, mudarPreco, comandoAnunciar, comandoCancelar, comandoMudar |
| 5327 a 5822 | 2.4.3: o preço dos seus anúncios desce sozinho | ehLendario, precoParaLiquido, zeroIA, inicioAnuncio, custoEmGemas, folgaComeco, prazoVenda, montarPlano, fracComeco, precoAlvo, comecoDe, concorrentes, custoEnxuto, custoCurto, origemDe, horasTxt, escadaPlano, proximoPreco, avaliarAnuncio, mudarAuto, estendeAoVencer, descidaShinyCfg, custoShinyDoBot, descidaShiny, descidaShinyTexto, avisoZeroShiny, comandoDescidaShiny, ajustarPrecos, comandoFixar, pedirVendas, itemDaLinha, listaFamilia, nicksFamilia, ehFamilia, nomeFamilia, anotarFamilia, marcarCompraFamilia, textoFamilia, recebeuMinhasCompras, livroVenda, recebeuMinhasVendas, custoFifoItem, consertarVendasItem2136, acharHunt, acharLutador, trocarCaca, trocarLutadorEHunt, comandoHunt, comandoAtivo |
| 5823 a 5838 | lances | acertarRelogio, agoraServidor, gastoPvp |
| 5839 a 5993 | 2.11.0: filtros de revenda e ponte com as contas extras | giroSemana, motivoGiro, filtroRevenda, classeExtras, tgApi, quadroEscrever, quadroGitHub, quadroPublicar, sinalSoExtras, sinalExtras |
| 5994 a 6703 | 2.11.41 (pedido dela em 20/11: "pode fazer com que todos os comandos da principal também valham para as secundárias") | extrasDados, salvarPlanosExtras, apelidoExtra, nickExtra, logComandoExtra, publicarComando, fichaExtra, pokemonsDaExtra, acharNaExtra, anuncioDaExtra, extraDoPokemon, compraDaExtra, custoExtra, rotaExtra, comandoExtra, textoColecaoExtra, novoPlanoExtra, naoVendeuA, anunciarNaExtra, pidDaExtra, mudarNaExtra, cancelarNaExtra, precoNaExtra, fixarNaExtra, lerDadosDaExtra, mandarCustosExtra, refItemMoeda, arredCoins, shinyDaExtra, anunciosLidos, vagasDaExtra, esperaCriarMs, planoVivo, planoVenceu, comprasParadas, quemSobeNaVaga, cuidarAnunciosExtras, v3OlharPedidoRelatorio, extrasTirados, marcarTiradoDaExtra, v3AnunciarComprasExtras, avaliarPlanoExtra, textoExtrasRelatorio, testarExtras, vigiaLinks, vigiaSinal, vigiaTexto, versaoRodando, versaoMaior, versaoConferir, versaoTexto, versaoEntrou, socorroDaAba, vigiaExtras, cautelaDe, cautelaTexto, comandoCautela, cautelaBarra, agendarLance, verificarLances, gastoGemas24h, emJogoGemas, lancePago, registrarPago, acharLance |
| 6704 a 6750 | 2.12.4 (V3): reserva do PvP | v3GanhoTroca, v3Reservar, v3NaReserva, v3TaxaVitoria, v3Trabalho, v3TextoReservas, v3RevisarReservas |
| 6751 a 6798 | 2.12.0 (V3, peça 1): Mercado próprio, varredura de reforço do PvP e comando "mercado" | v3Cfg, v3Set, v3Filtro, v3FeedTick, v3Patrimonio, v3Lista |
| 6799 a 6803 | 2.12.11 (V3): rotina da madrugada | v3NoiteLog, v3Hash |
| 6804 a 6910 | 2.12.75 (25/11, pedido dela: "pode fazer os comandos que você quiser para checar a qualidade da IA", até US$ 40) | testeIADados, testeIASubir, testeIAProximo, testeIADossie, testeIAComecar |
| 6911 a 7366 | 2.12.81 (25/11): trilha de shiny caro, em SIMULAÇÃO | simFaixaTeto, shinyForte, simDegrau, giroTeste, giroCfg, shinyGiro, shinyLentoAberto, giroNum, giroTexto, comandoGiro, simChance, simPct, simRedondo, simNuvem, simMaiorExtra, simAuto24, simGastoMes, baixarApoioShiny, preverShiny, dossieAoVivo, simLista, shinyPrecos, shinyPrecoAnotar, shinyPrecosTexto, simShinyOlhar, simProximo, simTexto, comandoSimulacao, censoComecar, censoPagina, censoEvento, censoFim, avisoSaqueMaior, v3NoiteComecar, v3NoiteFase, v3NoiteWiki, v3NoitePagina, v3NoitePerfil, v3NoiteEvento |
| 7367 a 7510 | 10/12 08h58, pedido dela: o site dos guias (pokeidleguide.io) lido sozinho, de madrugada | guiasPegar, guiasPegarBytes, guiaMarca, guiaImagens, guiaImagemNome, guiasMudancas, guiaArquivo, guiasMensagem, guiasLer, espelhoLigacoes, marcaInteira, espelhoLer, guiasHoraDeLer |
| 7511 a 7567 | 2.12.17 (V3): dados do painel da central das lives | v3Painel, v3PainelContarMeus, v3PainelSubir |
| 7568 a 7790 | 2.12.23 (V3): conselheiro do dia | v3Linha, v3ShinyMed, v3PreyMelhor, v3IdsHunt, v3PreyExtra, v3Kph, v3ViradaMs, v3ConselhoTexto, v3ComandoLote, v3Lote, v3ComandoMercado, v3Descer, v3Comando, analisarMercado |
| 7791 a 7826 | 2.11.53: Torneios da Comunidade (streamers abrem torneios; em 20/11 o Dersin abriu dois) | idDoDetalhe, guardarTorneio, textoTorneios |
| 7827 a 7941 | gravação de pedidos ao jogo (para o Claude aprender formatos novos) | mascarar, anuncioCitado, formaDe, rotina, saida, entrada |
| 7942 a 8097 | 2.14.0 (26/11, pedido dela: "você não consegue fazer os testes só? em grande quantidade"): laboratório de Treinamento | labBaixar, labProxima, labTick, labResultado, labTexto, leilaoPedir, leilaoGuardar, recebeuLeilao, recebeuLeilaoLote, leilaoTick, leilaoNome, leilaoAberto, comandoLeilao, leilaoRelatorio, receber, receberSaida, provavelCompra |
| 8098 a 8323 | 2.11.28: Passe, boosts e Outland (pedido dela em 18/11) | diaBR, inicioDiaBR, ativo, chaveBoost, horaMin, lerEstadoPasse, lerPasseTexto, diagAuto, lerWelcomeInteiro, passeResgatado, twitchShiny, proximoDoPasse, diaDeCaptura, autoCompleto, cuidarDoPasse, trocarBolas, v3BolaLigar, v3BolaVigia, fimDoBoostDaBeast, cuidarDaBeast, pedirLivesObj, lembreteVespera |
| 8324 a 8407 | Lembretes da Loja: Pacote de Suprimentos e Passe Premium | suprimentosAte, diaEHora, avisoSuprimentos, avisoPremium, lembrarDaLoja, lembrarBeast, ehOutland, melhorTierOutland, cuidarDaOutland |
| 8408 a 8453 | reposição automática no NPC | compraNaLoja, repor |
| 8454 a 8624 | situação da conta: contadores de farm e relatório (menu "Mandar relatório da conta") | novoFarm, anotarPkMud, porCimaDoRetrato, lerEstadoConta, anotarCaptura, contarBatalha, lerCampo, lerPvp, recebeuMeus, relatorioConta, pedirRelatorio, relatorioTexto, avisoEstoque |
| 8625 a 8711 | 2.11.44: Prey (atualização de 20/11) | chaveDiaPrey, preyCartela, preyBonusDe, preyBonusTexto, preyResumo, preyLog, preyLer, preyEscolher, preyDaConta, preyCuidar |
| 8712 a 9211 | 2.11.43: conselheiro de hunt (pedido dela em 20/11, com teste automático sem perguntar) | salvarCons, logCons, diaEvento, diaAgora, fimDoDiaCons, diaChaveData, escudoAgora, fatorEstagio, valorShiny, espDaHunt, valorHunt, efetivo, effHunt, medCons, chaveCons, conselheiroEv, medir, bolaRef, chanceDe, pctBr, vezesBr, nomeOp, trocarPara, noLugar, outraCoisaMexe, voltarBase, pararPorMao, avaliarTeste, candidatasCons, jaTestado, cicloConselheiro, cuidarConselheiro, textoConselheiro, comandoConselheiro, checarHuntsNovas, olharSaldo, checar, ligar |

## pokeidle-lives.user.js (versão 1.50, 2380 linhas, 15 seções)

| Linhas | Seção | Funções declaradas |
|---|---|---|
| 1 a 33 | cabeçalho e começo do script | escondidaReal, visivelReal |
| 34 a 57 | CONFIGURAÇÃO |  |
| 58 a 466 | FUNÇÕES PURAS (testadas fora do navegador) | tiposDePremios, pacotesDoCanal, maxHoras, horasResgataveis, melhorPacote, pacotesDePremios, versaoMaior, urlCanal, urlCurta, recomendar, textoRecomendacao, precisaSequencia, escolherCanal, extrairCanais, lerListaColada, lerNumeroTela, avaliarContagem, ajustarAbas, posicaoJanela, planoResgate, horaCurta, milhar, textoPlano, lerComandoResgate, lerOrdemTexto, combinarPacotes, lerEstadoJogo, ordenarCanaisDoResgate, fimPelasDuasLeituras, leiturasTxt, entregasDoResgate, resumoEntregas, botaoQueAbreOChat |
| 467 a 483 | 1.50 (15/12/2026 11h44): Capture Boost da Twitch ligado direto. Pedido dela: "quero deixar o boost de capture da Twitch ligado 24 horas sem parar, que | capturaAutoQuer, saldoCaiu |
| 484 a 640 | NAVEGADOR | agora, gravarKick, ler, gravar, $, dorme, logar, hora, cookie, cfg, canais, naoSegue, idFixo, centralViva, atualizarCustos, souLider, abasDe |
| 641 a 786 | leitura das plataformas | gqlTwitch, lerTwitch, kickJson, lerKickVivo, lerKickSaldo, lerSegueTwitch, lerPremiosTwitch, listaDePremiosKick, lerPremiosKick, premiosDaTela, fimDoBonus, anotarFins, autoCapturaEstado, autoXpEstadoGlobal |
| 787 a 943 | ORDENS DE RESGATE (1.21) | textoOrdem, criarOrdem, textoOrdens, descreverPacotes, guardarOpcoes, lerSegueKick, guardarSaldo, logarVarredura, atualizarPlataforma |
| 944 a 1398 | ABA DE LIVE (Twitch ou Kick) | plataformaDaPagina, canalDaUrl, idDaAba, iniciarAba, fechar, navegar, clicarPortao, clicarBau, videoTocando, saldoDaTela, lerMeuSaldo, ciclo, aparecer, vis, txt, rotulo, temNumero, menuAberto, testarResgate |
| 1399 a 1541 | PÁGINA DO JOGO | iniciarJogo, capturar, cicloJogo, recebeuPonte, aplicarJogo, pedirJogo, responder |
| 1542 a 2102 | CENTRAL (aba sem vídeo, numa janela só das lives) | iniciarCentral, montarPainel, lerPainelGh, desenharDash, mostrar, ciclo, abrirAbas, reiniciarAba, custoNoCanal, abasAbertas, canaisQuePagam, executarResgate, vivoAgora, conferirResgates, conferirEntregas, reverBloqueios, resgatarAgora, autoXp, autoCaptura, mudarOrdem, executarOrdens, conferirVersao, recarregarAbasAntigas |
| 2103 a 2234 | RELATÓRIO | montarRelatorio, relatorio |
| 2235 a 2286 | LIGAR, DESLIGAR, PLANO | ligar, mudarAbas, desligar, textoPlanoAgora |
| 2287 a 2343 | GITHUB (1.16) | ghChave, ghB64, ghUrl, ghSha, ghSubir, ghRelatorio, ghMenuChave |
| 2344 a 2363 | MENU DO TAMPERMONKEY |  |
| 2364 a 2380 | QUEM SOU EU |  |

## pokeidle-extra.user.js (versão 1.84, 1418 linhas, 19 seções)

| Linhas | Seção | Funções declaradas |
|---|---|---|
| 1 a 18 | cabeçalho e começo do script |  |
| 19 a 72 | REGRAS (tudo que dá para ajustar está aqui) |  |
| 73 a 90 | memória (fica no navegador deste perfil) | salvar, agora, hora, fmt, registrar |
| 91 a 152 | estado da conta, montado com o que o servidor manda | doDia, outlandAlvo, somLigar, somEstado, somaItens, huntDe, nomeHunt, taxaXp, conta |
| 153 a 372 | 1.5: avisos de captura | avisar, fichaTxt, textoCaptura, capturaAvaliada, vencidosParados, capturasSemResposta, conferirColecao, fundirEstado, mudouLugar, meusAnuncios, receber, receber2, aprender, mandar, religarBola |
| 373 a 424 | 1) repor poção e revive | contaArremessa, repor |
| 425 a 499 | 2) parada no Centro: cura e volta | religar, diaNovo, fugirDoDia, quedaXp |
| 500 a 617 | 3) escada de hunts | degraus, brecha, trocarPara, passoTroca, passoTroca2, escada |
| 618 a 622 | 4) 1.6: sorteios do Mercado a pedido da principal |  |
| 623 a 853 | 1.84 (14/12/2026): farm e Pokedex no relatório das extras, como na principal. Pedido dela: "era para as secundárias terem sempre o mesmo tipo de infor | farmNovo, farmEvento, farmTxt, dexTxt, ehPrincipal, inteiro, reservaSorteio, estoqueParado, receberSinal, passoSorteio, anotarResposta, eventoMercado, sortTxt, quandoComprou, textoCompraAnunciada, paradoNaConta, outroEsperaVaga, anunciarNaHora, pendDe, comprasSemAnuncio, shinyDoSinal, precoShinyComprado, botaoAnunciarShiny, textoGanhou, amostrar |
| 854 a 1086 | 5) 1.20: comandos da principal (os mesmos do Telegram da principal, com o nome desta conta na frente) | pidDe, semAcentoX, taxaPk, liquidoPk, nomeCompra, descAn, moedaTxt, guardarMeus, pedirMeus, sumiu, vendidoNaHora, conferirSumidos, vendasDaConta, respostaJogo, textoJogo, subirRelatorio, statusTexto, executarComando, cmdHunt, cmdAnunciar, cmdMudar, cmdCancelar, subirEstado, dadosParaPrincipal |
| 1087 a 1109 | 1.15: vigia da própria conta | vigiar |
| 1110 a 1136 | relógio | cuidarDoPasse, tique |
| 1137 a 1164 | 1.23: custo ou captura nas mensagens de anúncio (pedido dela em 20/11) | minhaCapturaExtra, ligarCustos, origemExtra |
| 1165 a 1225 | 1.22: Depot ao NPC e mensagens de negociação | lixoExtra, venderDepotExtra, nomeDoAnuncioCom, avisarComercio, comercioEvento |
| 1226 a 1280 | 1.21: Prey (atualização de 20/11) | diaPrey, preyC0, preyBonusTxt, preyDoEstado, preyEvento, preyEscolher, preyCuidar |
| 1281 a 1300 | etiqueta na tela (clique abre o registro) | situacao, dh, ativoTxt |
| 1301 a 1398 | 1.83 (14/12/2026): trilha de abates do inicial no relatório. Pedido dela: "Quero também o Ao2 das extras no relatório" (ela conferia à mão na ficha do | inicialTxt, nomeRelatorio, relatorio, baixarRelatorio, pintar |
| 1399 a 1418 | ligação com a conexão do jogo (mesma técnica da ponte) | escutar |

## pokeidle-extra-ponte.user.js (versão 1.19, 341 linhas, 1 seções)

| Linhas | Seção | Funções declaradas |
|---|---|---|
| 1 a 341 | cabeçalho e começo do script | guardado, horaCurta, mandar, reenviarPendentes, mandarArquivo, ghChave, ghB64, ghUrl, ghShaDe, estadoSubir, ghSubir, ghMenuChave, relatorioChegou, paraPagina, situacao, lerQuadroTexto, entregar, minutos, leituraBoa, semLeitura, lerArquivo, lerFixada, lerQuadro, versaoMaior, versaoConferir, socorroDaAba |
