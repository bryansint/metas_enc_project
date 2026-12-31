/**
 * Catálogo "Semillas de la Palabra" por área con su versión personalizada en primera persona.
 */
const AREAS_METAS = [
  'Salud Divina',
  'Prosperidad',
  'Ministerio y Encuentro',
  'Amor Incondicional y Perdón',
  'Fe y Crecimiento Espiritual',
  'Familia Bendita',
  'Semillas de Salvación',
  'Conexión con los Dones (Padres Espirituales)',
  'Estudios / Personal'
];

const CATALOGO_VERSICULOS = [
  // Salud Divina
  {
    id: 'salud-1',
    area: 'Salud Divina',
    cita: 'Salmos 34:20',
    texto: 'Él guarda todos sus huesos; Ni uno de ellos será quebrantado.',
    personalizado: 'Él guarda todos mis huesos; ni uno de ellos será quebrantado.'
  },
  {
    id: 'salud-2',
    area: 'Salud Divina',
    cita: 'Isaías 53:4-5',
    texto: 'Ciertamente llevó él nuestras enfermedades, y sufrió nuestros dolores; y nosotros le tuvimos por azotado, por herido de Dios y abatido. Mas él herido fue por nuestras rebeliones, molido por nuestros pecados; el castigo de nuestra paz fue sobre él, y por su llaga fuimos nosotros curados.',
    personalizado: 'Ciertamente llevó él mis enfermedades, y sufrió mis dolores; y nosotros le tuvimos por azotado, por herido de Dios y abatido. Mas él herido fue por mis rebeliones, molido por mis pecados; el castigo de mi paz fue sobre él, y por su llaga fui curado.'
  },
  {
    id: 'salud-3',
    area: 'Salud Divina',
    cita: 'Salmos 103:3',
    texto: 'Él es quien perdona todas tus iniquidades, el que sana todas tus dolencias.',
    personalizado: 'Él es quien perdona todas mis iniquidades, el que sana todas mis dolencias.'
  },
  {
    id: 'salud-4',
    area: 'Salud Divina',
    cita: 'Salmos 91:9-10',
    texto: 'Porque has puesto a Jehová, que es mi esperanza, al Altísimo por tu habitación, no te sobrevendrá mal, ni plaga tocará tu morada.',
    personalizado: 'Porque he puesto a Jehová, que es mi esperanza, al Altísimo por mi habitación, no me sobrevendrá mal, ni plaga tocará mi morada.'
  },
  {
    id: 'salud-5',
    area: 'Salud Divina',
    cita: 'Éxodo 15:26',
    texto: 'Y dijo: Si oyeres atentamente la voz de Jehová tu Dios, e hicieres lo recto delante de sus ojos, y dieres oído a sus mandamientos, y guardares todos sus estatutos, ninguna enfermedad de las que envíe a los egipcios te enviaré a ti; porque yo soy Jehová tu sanador.',
    personalizado: 'Y dijo: Si oigo atentamente la voz de Jehová mi Dios, y hago lo recto delante de sus ojos, y doy oído a sus mandamientos, y guardo todos sus estatutos, ninguna enfermedad de las que envíe a los egipcios enviará a mí; porque Él es Jehová mi sanador.'
  },
  {
    id: 'salud-6',
    area: 'Salud Divina',
    cita: 'Deuteronomio 7:15',
    texto: 'Y quitará Jehová de ti toda enfermedad; y todas las malas plagas de Egipto que tú conoces no las pondrá sobre ti, antes las pondrá sobre todos los que te aborrecieren.',
    personalizado: 'Y quitará Jehová de mí toda enfermedad; y todas las malas plagas de Egipto que yo conozco no las pondrá sobre mí, antes las pondrá sobre todos los que me aborrecen.'
  },
  {
    id: 'salud-7',
    area: 'Salud Divina',
    cita: 'Gálatas 3:13',
    texto: 'Cristo nos redimió de la maldición de la ley, hecho por nosotros maldición (porque está escrito: Maldito todo el que es colgado en un madero).',
    personalizado: 'Cristo me redimió de la maldición de la ley, hecho por mí maldición (porque está escrito: Maldito todo el que es colgado en un madero).'
  },
  {
    id: 'salud-8',
    area: 'Salud Divina',
    cita: 'Salmos 107:20-21',
    texto: 'Envió su palabra, y los sanó, y los libró de su ruina. Alaben la misericordia de Jehová, y sus maravillas para con los hijos de los hombres.',
    personalizado: 'Envió su palabra, y me sanó, y me libró de mi ruina. Alabo la misericordia de Jehová, y sus maravillas para conmigo.'
  },

  // Prosperidad
  {
    id: 'prosp-1',
    area: 'Prosperidad',
    cita: 'Malaquías 3:10',
    texto: 'Traed todos los diezmos al alfolí y haya alimento en mi casa; y probadme ahora en esto, dice Jehová de los ejércitos, si no os abriré las ventanas de los cielos, y derramaré sobre vosotros bendición hasta que sobreabunde.',
    personalizado: 'Traigo todos mis diezmos al alfolí, y hay alimento en la casa de mi Dios; y Él abre las ventanas de los cielos sobre mí y derrama bendición hasta que sobreabunde.'
  },
  {
    id: 'prosp-2',
    area: 'Prosperidad',
    cita: '3 Juan 1:2',
    texto: 'Amado, yo deseo que tú seas prosperado en todas las cosas, y que tengas salud, así como prospera tu alma.',
    personalizado: 'Soy amado por Dios, y Él desea que yo sea prosperado en todas las cosas, que tenga salud, así como prospera mi alma.'
  },
  {
    id: 'prosp-3',
    area: 'Prosperidad',
    cita: '2 Corintios 9:8',
    texto: 'Y poderoso es Dios para hacer que abunde en vosotros toda gracia, a fin de que, teniendo siempre en todas las cosas todo lo suficiente, abundéis para toda buena obra.',
    personalizado: 'Dios es poderoso para hacer que abunde en mí toda gracia, para que siempre, en todas las cosas, tenga todo lo suficiente y abunde para toda buena obra.'
  },
  {
    id: 'prosp-4',
    area: 'Prosperidad',
    cita: 'Filipenses 4:19',
    texto: 'Mi Dios, pues, suplirá todo lo que os falta conforme a sus riquezas en gloria en Cristo Jesús.',
    personalizado: 'Mi Dios suple todo lo que me falta conforme a sus riquezas en gloria en Cristo Jesús.'
  },
  {
    id: 'prosp-5',
    area: 'Prosperidad',
    cita: 'Salmos 23:1',
    texto: 'Jehová es mi pastor; nada me faltará.',
    personalizado: 'Jehová es mi pastor; nada me falta.'
  },
  {
    id: 'prosp-6',
    area: 'Prosperidad',
    cita: '2 Pedro 1:3',
    texto: 'Como todas las cosas que pertenecen a la vida y a la piedad nos han sido dadas por su divino poder, mediante el conocimiento de aquel que nos llamó por su gloria y excelencia.',
    personalizado: 'Por su divino poder, tengo todas las cosas que pertenecen a la vida y a la piedad, mediante el conocimiento de aquel que me llamó por su gloria y excelencia.'
  },
  {
    id: 'prosp-7',
    area: 'Prosperidad',
    cita: 'Isaías 1:19 y Isaías 61:6',
    texto: 'Si quisiereis y oyereis, comeréis el bien de la tierra. Y vosotros seréis llamados sacerdotes de Jehová, ministros de nuestro Dios; comeréis las riquezas de las naciones, y con su gloria seréis sublimados.',
    personalizado: 'Porque quiero y obedezco a Dios, como el bien de la tierra. Soy llamado sacerdote de Jehová, ministro de mi Dios; como las riquezas de las naciones, y con su gloria soy sublimado.'
  },
  {
    id: 'prosp-8',
    area: 'Prosperidad',
    cita: '2 Corintios 9:10',
    texto: 'Y el que da semilla al que siembra, y pan al que come, proveerá y multiplicará vuestra sementera, y aumentará los frutos de vuestra justicia.',
    personalizado: 'Dios me da semilla para sembrar y pan para comer; Él provee y multiplica mi sementera, y aumenta los frutos de mi justicia.'
  },
  {
    id: 'prosp-9',
    area: 'Prosperidad',
    cita: '2 Corintios 8:9',
    texto: 'Porque ya conocéis la gracia de nuestro Señor Jesucristo, que por amor a vosotros se hizo pobre, siendo rico, para que vosotros con su pobreza fueseis enriquecidos.',
    personalizado: 'Conozco la gracia de mi Señor Jesucristo, que por amor a mí se hizo pobre, siendo rico, para que con su pobreza yo fuera enriquecido.'
  },

  // Ministerio y Encuentro
  {
    id: 'min-1',
    area: 'Ministerio y Encuentro',
    cita: 'Job 22:28',
    texto: 'Determinarás asimismo una cosa, y te será firme, y sobre tus caminos resplandecerá luz.',
    personalizado: 'Determino una cosa, y me será firme, y sobre mis caminos resplandece luz.'
  },
  {
    id: 'min-2',
    area: 'Ministerio y Encuentro',
    cita: 'Isaías 55:5',
    texto: 'He aquí, llamarás a gente que no conociste, y gentes que no te conocieron correrán a ti, por causa de Jehová tu Dios, y del Santo de Israel que te ha honrado.',
    personalizado: 'Llamo a gente que no conocía, y gentes que no me conocían corren a mí, por causa de Jehová mi Dios, y del Santo de Israel que me ha honrado.'
  },
  {
    id: 'min-3',
    area: 'Ministerio y Encuentro',
    cita: 'Hechos 2:47',
    texto: 'Alabando a Dios, y teniendo favor con todo el pueblo. Y el Señor añadía cada día a la iglesia los que habían de ser salvos.',
    personalizado: 'Alabo a Dios y tengo favor con todo el pueblo. Y el Señor añade cada día a mi vida y ministerio los que han de ser salvos.'
  },
  {
    id: 'min-4',
    area: 'Ministerio y Encuentro',
    cita: 'Marcos 16:15 y Romanos 15:19',
    texto: 'Y les dijo: Id por todo el mundo y predicad el evangelio a toda criatura. Con potencia de señales y prodigios, en el poder del Espíritu de Dios; de manera que desde Jerusalén, y por los alrededores hasta Ilírico, todo lo he llenado del evangelio de Cristo.',
    personalizado: 'Voy por todo el mundo y predico el evangelio a toda criatura, con potencia de señales y prodigios, en el poder del Espíritu de Dios. De manera que desde mi lugar hasta los confines de la tierra, lleno todo con el evangelio de Cristo.'
  },

  // Amor Incondicional y Perdón
  {
    id: 'amor-1',
    area: 'Amor Incondicional y Perdón',
    cita: 'Colosenses 3:13',
    texto: 'Soportándoos unos a otros, y perdonándoos unos a otros si alguno tuviere queja contra otro. De la manera que Cristo os perdonó, así también hacedlo vosotros.',
    personalizado: 'Soporto a otros y perdono a los que tienen queja contra mí. De la manera que Cristo me perdonó, así también yo perdono.'
  },
  {
    id: 'amor-2',
    area: 'Amor Incondicional y Perdón',
    cita: 'Proverbios 17:9',
    texto: 'El que cubre la falta busca amistad; mas el que la divulga aparta al amigo.',
    personalizado: 'Yo cubro la falta de otros y busco la amistad; no divulgo el error, para no apartar al amigo.'
  },
  {
    id: 'amor-3',
    area: 'Amor Incondicional y Perdón',
    cita: '1 Juan 2:10',
    texto: 'El que ama a su hermano, permanece en la luz, y en él no hay tropiezo.',
    personalizado: 'Amo a mis hermanos, permanezco en la luz, y en mí no hay tropiezo.'
  },
  {
    id: 'amor-4',
    area: 'Amor Incondicional y Perdón',
    cita: 'Jeremías 31:34',
    texto: 'Y no enseñará más ninguno a su prójimo, ni ninguno a su hermano, diciendo: Conoce a Jehová; porque todos me conocerán, desde el más pequeño de ellos hasta el más grande, dice Jehová; porque perdonaré la maldad de ellos, y no me acordaré más de su pecado.',
    personalizado: 'No necesito enseñar a mi prójimo ni a mi hermano, diciendo: Conoce a Jehová; porque yo le conozco, desde lo más pequeño en mí hasta lo más grande. Jehová perdonó mi maldad, y no se acuerda más de mi pecado.'
  },

  // Fe y Crecimiento Espiritual
  {
    id: 'fe-1',
    area: 'Fe y Crecimiento Espiritual',
    cita: 'Romanos 10:19',
    texto: 'También digo: ¿No ha conocido esto Israel? Primeramente Moisés dice: Yo os provocaré a celos con un pueblo que no es pueblo; Con pueblo insensato os provocaré a ira.',
    personalizado: 'He oído, y por toda la tierra ha salido la voz de Dios, y hasta los confines del mundo llegan sus palabras.'
  },
  {
    id: 'fe-2',
    area: 'Fe y Crecimiento Espiritual',
    cita: 'Romanos 4:17',
    texto: '(Como está escrito: Te he puesto por padre de muchas gentes) delante de Dios, a quien creyó, el cual da vida a los muertos y llama las cosas que no son, como si fuesen.',
    personalizado: 'Como está escrito, Dios me ha puesto por padre de muchas gentes. Él da vida a los muertos y llama las cosas que no son, como si fuesen.'
  },
  {
    id: 'fe-3',
    area: 'Fe y Crecimiento Espiritual',
    cita: 'Marcos 9:23',
    texto: 'Jesús le dijo: Si puedes creer, al que cree todo le es posible.',
    personalizado: 'Yo creo, y todo me es posible porque tengo fe en Dios.'
  },
  {
    id: 'fe-4',
    area: 'Fe y Crecimiento Espiritual',
    cita: '2 Corintios 4:18',
    texto: 'No mirando nosotros las cosas que se ven, sino las que no se ven; porque las cosas que se ven son temporales, pero las que no se ven son eternas.',
    personalizado: 'No miro las cosas que se ven, sino las que no se ven; porque las cosas que se ven son temporales, pero las que no se ven son eternas.'
  },
  {
    id: 'fe-5',
    area: 'Fe y Crecimiento Espiritual',
    cita: '2 Corintios 5:7',
    texto: 'Porque por fe andamos, no por vista.',
    personalizado: 'Por fe ando, no por vista.'
  },
  {
    id: 'fe-6',
    area: 'Fe y Crecimiento Espiritual',
    cita: 'Efesios 1:17-19',
    texto: 'Para que el Dios de nuestro Señor Jesucristo, el Padre de gloria, os dé espíritu de sabiduría y de revelación en el conocimiento de él, alumbrando los ojos de vuestro entendimiento, para que sepáis cuál es la esperanza a que él os ha llamado, y cuál es la riqueza de la gloria de su herencia en los santos, y cuál la supereminente grandeza de su poder para con nosotros los que creemos, según la operación del poder de su fuerza.',
    personalizado: 'Dios, el Padre de nuestro Señor Jesucristo, me da espíritu de sabiduría y revelación en el conocimiento de Él, alumbrando los ojos de mi entendimiento, para que sepa la esperanza a que me ha llamado, la riqueza de la gloria de su herencia en los santos, y la supereminente grandeza de su poder para conmigo, según la operación del poder de su fuerza.'
  },
  {
    id: 'fe-7',
    area: 'Fe y Crecimiento Espiritual',
    cita: 'Colosenses 1:9',
    texto: 'Por lo cual también nosotros, desde el día que lo oímos, no cesamos de orar por vosotros, y de pedir que seáis llenos del conocimiento de su voluntad en toda sabiduría e inteligencia espiritual.',
    personalizado: 'Desde el día que lo oí, no ceso de orar por mí mismo, pidiendo que sea lleno del conocimiento de su voluntad en toda sabiduría e inteligencia espiritual.'
  },
  {
    id: 'fe-8',
    area: 'Fe y Crecimiento Espiritual',
    cita: 'Romanos 12:2',
    texto: 'No os conforméis a este siglo, sino transformaos por medio de la renovación de vuestro entendimiento, para que comprobéis cuál sea la buena voluntad de Dios, agradable y perfecta.',
    personalizado: 'No me conformo a este siglo, sino que me transformo por medio de la renovación de mi entendimiento, para que compruebe cuál sea la buena voluntad de Dios, agradable y perfecta.'
  },

  // Familia Bendita
  {
    id: 'fam-1',
    area: 'Familia Bendita',
    cita: 'Proverbios 22:6',
    texto: 'Instruye al niño en su camino, y aun cuando fuere viejo no se apartará de él.',
    personalizado: 'Instruyo a los niños en su camino, y aun cuando sean viejos no se apartarán de él.'
  },
  {
    id: 'fam-2',
    area: 'Familia Bendita',
    cita: 'Efesios 6:1-3',
    texto: 'Hijos, obedeced en el Señor a vuestros padres, porque esto es justo. Honra a tu padre y a tu madre, que es el primer mandamiento con promesa; para que te vaya bien, y seas de larga vida sobre la tierra.',
    personalizado: 'Obedezco a mis padres en el Señor, porque esto es justo. Honro a mi padre y a mi madre, que es el primer mandamiento con promesa; para que me vaya bien y tenga larga vida sobre la tierra.'
  },
  {
    id: 'fam-3',
    area: 'Familia Bendita',
    cita: 'Josué 24:15',
    texto: 'Y si mal os parece servir a Jehová, escoged hoy a quién sirváis; si a los dioses a quienes sirvieron vuestros padres que estaban al otro lado del río, o a los dioses de los amorreos en cuya tierra habitáis. Pero yo y mi casa serviremos a Jehová.',
    personalizado: 'Si me parece mal servir a Jehová, escojo hoy a quién serviré; ya sea a los dioses de mis padres o a los dioses de los que están a mi alrededor. Pero yo y mi casa serviremos a Jehová.'
  },
  {
    id: 'fam-4',
    area: 'Familia Bendita',
    cita: 'Salmos 34:7',
    texto: 'El ángel de Jehová acampa alrededor de los que le temen, y los defiende.',
    personalizado: 'El ángel de Jehová acampa alrededor de mí, que le temo, y me defiende.'
  },
  {
    id: 'fam-5',
    area: 'Familia Bendita',
    cita: 'Malaquías 4:6',
    texto: 'Y él hará volver el corazón de los padres hacia los hijos, y el corazón de los hijos hacia sus padres; no sea que venga y hiera la tierra con maldición.',
    personalizado: 'Dios hace volver el corazón de los padres hacia los hijos, y el corazón de los hijos hacia sus padres; no dejando que venga y hiera la tierra con maldición.'
  },
  {
    id: 'fam-6',
    area: 'Familia Bendita',
    cita: 'Salmos 91:10',
    texto: 'No te sobrevendrá mal, ni plaga tocará tu morada.',
    personalizado: 'No me sobrevendrá mal, ni plaga tocará mi morada.'
  },
  {
    id: 'fam-7',
    area: 'Familia Bendita',
    cita: 'Salmos 112:7',
    texto: 'No tendrá temor de malas noticias; Su corazón está firme, confiado en Jehová.',
    personalizado: 'No temeré malos rumores; mi corazón está firme, confiado en Jehová.'
  },
  {
    id: 'fam-8',
    area: 'Familia Bendita',
    cita: 'Génesis 26:24',
    texto: 'Y se le apareció Jehová aquella noche, y le dijo: Yo soy el Dios de Abraham tu padre; no temas, porque yo estoy contigo, y te bendeciré, y multiplicaré tu descendencia, por amor de Abraham mi siervo.',
    personalizado: 'Jehová se me apareció aquella noche y me dijo: Yo soy el Dios de Abraham tu padre; no temas, porque yo estoy contigo, y te bendeciré, y multiplicaré tu descendencia, por amor de Abraham mi siervo.'
  },

  // Semillas de Salvación
  {
    id: 'salv-1',
    area: 'Semillas de Salvación',
    cita: 'Efesios 2:8-9',
    texto: 'Porque por gracia sois salvos por medio de la fe; y esto no de vosotros, pues es don de Dios; no por obras, para que nadie se gloríe.',
    personalizado: 'Soy salvo por gracia, mediante la fe; y esto no es de mí, sino un don de Dios; no por obras, para que nadie se gloríe.'
  },
  {
    id: 'salv-2',
    area: 'Semillas de Salvación',
    cita: 'Juan 1:12',
    texto: 'Mas a todos los que le recibieron, a los que creen en su nombre, les dio potestad de ser hechos hijos de Dios.',
    personalizado: 'Yo he recibido a Cristo, y creo en su nombre; Él me dio potestad de ser hecho hijo de Dios.'
  },
  {
    id: 'salv-3',
    area: 'Semillas de Salvación',
    cita: 'Juan 5:24',
    texto: 'De cierto, de cierto os digo: El que oye mi palabra, y cree al que me envió, tiene vida eterna; y no vendrá a condenación, sino que ha pasado de muerte a vida.',
    personalizado: 'He oído la palabra de Cristo y creo en el que me envió; tengo vida eterna, no vendré a condenación, sino que he pasado de muerte a vida.'
  },
  {
    id: 'salv-4',
    area: 'Semillas de Salvación',
    cita: 'Juan 3:16',
    texto: 'Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna.',
    personalizado: 'Porque de tal manera amó Dios al mundo, que dio a su Hijo unigénito, para que yo, que creo en Él, no me pierda, sino que tenga vida eterna.'
  },
  {
    id: 'salv-5',
    area: 'Semillas de Salvación',
    cita: 'Juan 14:6',
    texto: 'Jesús le dijo: Yo soy el camino, y la verdad, y la vida; nadie viene al Padre, sino por mí.',
    personalizado: 'Jesús es mi camino, mi verdad y mi vida; nadie viene al Padre, sino por Él.'
  },
  {
    id: 'salv-6',
    area: 'Semillas de Salvación',
    cita: 'Hechos 4:12',
    texto: 'Y en ningún otro hay salvación; porque no hay otro nombre bajo el cielo, dado a los hombres, en que podamos ser salvos.',
    personalizado: 'En ningún otro hay salvación; no hay otro nombre bajo el cielo, dado a los hombres, en el que pueda ser salvo.'
  },
  {
    id: 'salv-7',
    area: 'Semillas de Salvación',
    cita: 'Isaías 55:5',
    texto: 'He aquí, llamarás a gente que no conociste, y gente que no te conoció correrá a ti, por causa de Jehová tu Dios, y del Santo de Israel que te ha honrado.',
    personalizado: 'Llamaré a gente que no conocí, y gente que no me conoció correrá a mí, por causa de Jehová mi Dios, y del Santo de Israel, que me ha honrado.'
  },
  {
    id: 'salv-8',
    area: 'Semillas de Salvación',
    cita: 'Isaías 55:11',
    texto: 'Así será mi palabra que saliere de mi boca; no volverá a mí vacía, sino que hará lo que yo quiero, y será prosperada en aquello para que la envié.',
    personalizado: 'Así será la palabra de Dios que sale de su boca; no volverá vacía, sino que hará lo que Él quiere, y será prosperada en aquello para lo que Él la envió.'
  },

  // Conexión con los Dones (Padres Espirituales)
  {
    id: 'dones-1',
    area: 'Conexión con los Dones (Padres Espirituales)',
    cita: 'Jeremías 3:15',
    texto: 'Y os daré pastores según mi corazón, que os apacienten con ciencia y con inteligencia.',
    personalizado: 'Dios me da pastores según su corazón, que me apacientan con ciencia y con inteligencia.'
  },
  {
    id: 'dones-2',
    area: 'Conexión con los Dones (Padres Espirituales)',
    cita: 'Jeremías 23:4',
    texto: 'Y pondré sobre ellas pastores que las apacienten, y no temerán más, ni se amedrentarán, ni serán faltas, dice Jehová.',
    personalizado: 'Dios pone sobre mí pastores que me apacientan, y no temeré más, ni me amedrentaré, ni me faltará nada.'
  },
  {
    id: 'dones-3',
    area: 'Conexión con los Dones (Padres Espirituales)',
    cita: 'Hebreos 13:7',
    texto: 'Acordaos de vuestros pastores, que os hablaron la palabra de Dios; considera cuál haya sido el resultado de su conducta, e imitad su fe.',
    personalizado: 'Me acuerdo de mis pastores, que me hablaron la palabra de Dios; considero cuál ha sido el resultado de su conducta, e imito su fe.'
  },
  {
    id: 'dones-4',
    area: 'Conexión con los Dones (Padres Espirituales)',
    cita: 'Hebreos 13:17',
    texto: 'Obedeced a vuestros pastores, y sujetaos a ellos; porque ellos velan por vuestras almas, como quienes han de dar cuenta; para que lo hagan con alegría, y no quejándose, porque esto no os sería provechoso.',
    personalizado: 'Obedezco a mis pastores, y me sujeto a ellos; porque ellos velan por mi alma, como quienes han de dar cuenta; para que lo hagan con alegría, y no quejándose, porque esto me es provechoso.'
  },

  // Estudios / Personal
  {
    id: 'est-1',
    area: 'Estudios / Personal',
    cita: 'Filipenses 4:13',
    texto: 'Todo lo puedo en Cristo que me fortalece.',
    personalizado: 'Todo lo puedo en Cristo que me fortalece.'
  },
  {
    id: 'est-2',
    area: 'Estudios / Personal',
    cita: 'Proverbios 16:3',
    texto: 'Encomienda a Jehová tus obras, y tus pensamientos serán afirmados.',
    personalizado: 'Encomiendo a Jehová mis obras y estudios, y mis pensamientos son afirmados.'
  },
  {
    id: 'est-3',
    area: 'Estudios / Personal',
    cita: 'Santiago 1:5',
    texto: 'Y si alguno de vosotros tiene falta de sabiduría, pídala a Dios, el cual da a todos abundancia y sin reproche, y le será dada.',
    personalizado: 'Pido sabiduría a Dios, quien me la da abundantemente y sin reproche.'
  },
  {
    id: 'est-4',
    area: 'Estudios / Personal',
    cita: 'Josué 1:9',
    texto: 'Mira que te mando que te esfuerces y seas valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo en dondequiera que vayas.',
    personalizado: 'Me esfuerzo y soy valiente; no temo ni desmayo, porque Jehová mi Dios está conmigo dondequiera que vaya.'
  }
];

/**
 * Devuelve las áreas y semillas de la palabra para inicializar el frontend.
 * @return {{areas: string[], versiculos: Object[]}}
 */
function getCatalogoVersiculos_() {
  return {
    areas: AREAS_METAS,
    versiculos: CATALOGO_VERSICULOS
  };
}
