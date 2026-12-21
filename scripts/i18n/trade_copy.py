# Trade & Investment subpage copy (EN, PL draft). Facts limited to PCCP's published goals, benefits, partners and news.
TC = {}
def _tput(k, en, pl): TC[k] = (en, pl)

_tput('lede', "Whether you are entering the Philippines, looking toward Poland and Europe, or searching for partners and investment, this is where to start.",
    "Niezależnie od tego, czy wchodzisz na Filipiny, patrzysz w stronę Polski i Europy, czy szukasz partnerów i inwestycji, zacznij tutaj.")
_tput('how.title', "How the chamber can help you", "Jak izba może Ci pomóc")
_tput('for.title', "Who it is for", "Dla kogo")
_tput('help.title', "Tell us what you are looking for.", "Napisz, czego szukasz.")
_tput('help.body', "Write to the chamber with a short description of your company and your plans.", "Napisz do izby, krótko opisując swoją firmę i plany.")

TP = {}
TP['poland-philippines-cooperation'] = dict(
 intro=("Two countries, one growing partnership. PCCP works with public institutions on both sides, so your business can build on the relations between Poland and the Philippines.",
        "Dwa kraje, jedno rosnące partnerstwo. PCCP współpracuje z instytucjami publicznymi po obu stronach, aby Twoja firma mogła budować na relacjach między Polską a Filipinami."),
 lead=("Strong business starts with strong relations between countries.", "Silny biznes zaczyna się od silnych relacji między krajami."),
 body=[("PCCP works to strengthen economic, cultural, and social cooperation between Poland and the Philippines. It does this together with public institutions, including the Polish Embassy in Manila and the Polish Investment and Trade Agency (PAIH), and with local chambers of commerce.",
        "PCCP działa na rzecz wzmacniania współpracy gospodarczej, kulturalnej i społecznej między Polską a Filipinami. Robi to wspólnie z instytucjami publicznymi, w tym z Ambasadą RP w Manili i Polską Agencją Inwestycji i Handlu (PAIH), oraz z lokalnymi izbami gospodarczymi."),
       ("For your company, that cooperation means a clearer path: the right introductions, a place at the events where both business communities meet, and a chamber that works alongside the institutions shaping relations between the two countries.",
        "Dla Twojej firmy ta współpraca oznacza prostszą drogę: właściwe kontakty, miejsce na wydarzeniach, na których spotykają się obie społeczności biznesowe, oraz izbę, która działa obok instytucji kształtujących relacje między oboma krajami.")],
 help=[("Introductions through institutions","Kontakty przez instytucje","Meet the people behind Polish and Philippine trade and investment through PCCP's cooperation with the Polish Embassy, PAIH, and local chambers.","Poznaj ludzi stojących za polsko-filipińskim handlem i inwestycjami dzięki współpracy PCCP z Ambasadą RP, PAIH i lokalnymi izbami."),
       ("Events that bring both sides together","Wydarzenia łączące obie strony","Receive invitations to business events, forums, and trade missions where Polish and Filipino companies and institutions meet.","Otrzymuj zaproszenia na wydarzenia biznesowe, fora i misje handlowe, na których spotykają się polskie i filipińskie firmy oraz instytucje."),
       ("Visibility for your company","Widoczność Twojej firmy","Have your company promoted on PCCP's platforms and media channels.","Promuj swoją firmę na platformach i w kanałach medialnych PCCP."),
       ("Guidance across two frameworks","Wsparcie w dwóch systemach","Get support in navigating the regulatory and investment frameworks of Poland and the Philippines.","Uzyskaj wsparcie w poruszaniu się po ramach regulacyjnych i inwestycyjnych Polski i Filipin.")],
 who=[("Polish companies","Polskie firmy","Building a presence in the Philippines and Southeast Asia.","Budujące obecność na Filipinach i w Azji Południowo-Wschodniej."),
      ("Filipino companies","Filipińskie firmy","Looking for partners in Poland and the European Union.","Szukające partnerów w Polsce i Unii Europejskiej."),
      ("Institutions and organizations","Instytucje i organizacje","Ready to take part in Polish-Philippine cooperation.","Gotowe do udziału we współpracy polsko-filipińskiej.")])
TP['doing-business-in-the-philippines'] = dict(
 intro=("Enter the Philippine market with a chamber that connects both sides. PCCP supports Polish businesses taking their first and next steps in the Philippines.",
        "Wejdź na rynek filipiński z izbą, która łączy obie strony. PCCP wspiera polskie firmy w ich pierwszych i kolejnych krokach na Filipinach."),
 lead=("Your first steps in the Philippines, taken with the right partners.", "Twoje pierwsze kroki na Filipinach, stawiane z właściwymi partnerami."),
 body=[("Entering a new market is easier when you are not starting from zero. PCCP supports Polish businesses entering the Philippine market and connects them with Filipino entrepreneurs, investors, and institutions.",
        "Wejście na nowy rynek jest łatwiejsze, gdy nie zaczynasz od zera. PCCP wspiera polskie firmy wchodzące na rynek filipiński i łączy je z filipińskimi przedsiębiorcami, inwestorami oraz instytucjami."),
       ("Through business delegations and investment missions, PCCP has brought Polish companies into direct contact with Philippine cities and companies, from Batangas City to Malolos in Bulacan. As a member, your company can be part of that work.",
        "Dzięki delegacjom biznesowym i misjom inwestycyjnym PCCP zapewniła polskim firmom bezpośredni kontakt z filipińskimi miastami i przedsiębiorstwami, od Batangas City po Malolos w prowincji Bulacan. Jako członek Twoja firma może być częścią tej pracy.")],
 help=[("Direct introductions","Bezpośrednie kontakty","Access PCCP's business network and direct introductions to potential Philippine partners.","Korzystaj z sieci biznesowej PCCP i bezpośrednich kontaktów z potencjalnymi partnerami na Filipinach."),
       ("Delegations and missions","Delegacje i misje","Take part in visits and investment missions to Philippine cities and companies.","Weź udział w wizytach i misjach inwestycyjnych do filipińskich miast i firm."),
       ("Regulatory orientation","Orientacja w przepisach","Get support in navigating the Philippine regulatory and investment framework.","Uzyskaj wsparcie w poruszaniu się po filipińskich ramach regulacyjnych i inwestycyjnych."),
       ("A visible presence","Widoczna obecność","Show your products and expertise at business events and trade fairs, and on PCCP's platforms and media channels.","Pokaż swoje produkty i wiedzę na wydarzeniach biznesowych i targach oraz na platformach i w kanałach medialnych PCCP.")],
 who=[("Exporters","Eksporterzy","Polish companies looking for buyers, distributors, or partners in the Philippines.","Polskie firmy szukające odbiorców, dystrybutorów lub partnerów na Filipinach."),
      ("Investors","Inwestorzy","Polish investors exploring the Philippine market.","Polscy inwestorzy poznający rynek filipiński."),
      ("Service providers","Usługodawcy","Polish firms ready to work with Philippine clients and partners.","Polskie firmy gotowe do pracy z filipińskimi klientami i partnerami.")])
TP['doing-business-in-poland'] = dict(
 intro=("Poland can be your way into the European Union. PCCP supports Filipino companies seeking partners in Poland and across the EU.",
        "Polska może być Twoją drogą do Unii Europejskiej. PCCP wspiera filipińskie firmy szukające partnerów w Polsce i w całej UE."),
 lead=("From the Philippines to Poland, and on to Europe.", "Z Filipin do Polski, a dalej do Europy."),
 body=[("Poland is a member of the European Union and part of its single market. For a Filipino company, a partner in Poland can be the start of a wider European story.",
        "Polska jest członkiem Unii Europejskiej i częścią jej jednolitego rynku. Dla filipińskiej firmy partner w Polsce może być początkiem szerszej europejskiej historii."),
       ("PCCP supports Filipino companies seeking partnerships in Poland and the European Union. It works with the Polish Embassy in Manila and the Polish Investment and Trade Agency (PAIH), and connects you with Polish entrepreneurs, investors, and institutions.",
        "PCCP wspiera filipińskie firmy poszukujące partnerów w Polsce i Unii Europejskiej. Współpracuje z Ambasadą RP w Manili i Polską Agencją Inwestycji i Handlu (PAIH) oraz łączy Cię z polskimi przedsiębiorcami, inwestorami i instytucjami.")],
 help=[("Partners in Poland","Partnerzy w Polsce","Access PCCP's network and direct introductions to potential Polish partners.","Korzystaj z sieci PCCP i bezpośrednich kontaktów z potencjalnymi polskimi partnerami."),
       ("Institutional contacts","Kontakty instytucjonalne","Benefit from PCCP's cooperation with the Polish Embassy and PAIH.","Korzystaj ze współpracy PCCP z Ambasadą RP i PAIH."),
       ("Regulatory orientation","Orientacja w przepisach","Get support in navigating the Polish regulatory and investment framework.","Uzyskaj wsparcie w poruszaniu się po polskich ramach regulacyjnych i inwestycyjnych."),
       ("Events and missions","Wydarzenia i misje","Receive invitations to events, forums, and trade missions.","Otrzymuj zaproszenia na wydarzenia, fora i misje handlowe.")],
 who=[("Filipino exporters","Filipińscy eksporterzy","Looking for buyers and distributors in Poland and the EU.","Szukający odbiorców i dystrybutorów w Polsce i UE."),
      ("Growing companies","Rozwijające się firmy","Ready to open a European chapter of their business.","Gotowe otworzyć europejski rozdział swojej działalności."),
      ("Partners and investors","Partnerzy i inwestorzy","Seeking Polish partners for joint projects.","Szukający polskich partnerów do wspólnych projektów.")])
TP['investment-opportunities'] = dict(
 intro=("Opportunity is built on the right meetings. PCCP brings companies, investors, and public institutions to the same table.",
        "Okazje rodzą się z właściwych spotkań. PCCP zaprasza firmy, inwestorów i instytucje publiczne do jednego stołu."),
 lead=("Where investors, companies, and institutions meet.", "Tu spotykają się inwestorzy, firmy i instytucje."),
 body=[("Good investments start with good information and trusted contacts. PCCP facilitates meetings, B2B contacts, and investment missions between companies, investors, and public institutions in Poland and the Philippines.",
        "Dobre inwestycje zaczynają się od dobrej informacji i zaufanych kontaktów. PCCP ułatwia spotkania, kontakty B2B i misje inwestycyjne między firmami, inwestorami i instytucjami publicznymi w Polsce i na Filipinach."),
       ("PCCP-facilitated delegations have explored business and investment opportunities in Philippine cities, including Batangas City and Malolos in Bulacan.",
        "Delegacje organizowane z udziałem PCCP poznawały możliwości biznesowe i inwestycyjne w filipińskich miastach, w tym w Batangas City i Malolos w prowincji Bulacan.")],
 help=[("Investment missions","Misje inwestycyjne","Join missions that explore business and investment opportunities in Philippine cities.","Dołącz do misji poznających możliwości biznesowe i inwestycyjne w filipińskich miastach."),
       ("B2B meetings","Spotkania B2B","Meet companies and investors through PCCP's B2B contacts and meetings.","Poznawaj firmy i inwestorów dzięki kontaktom i spotkaniom B2B organizowanym przez PCCP."),
       ("Access to institutions","Dostęp do instytucji","Connect with public institutions through PCCP's cooperation with the Polish Embassy, PAIH, and local chambers.","Nawiąż kontakt z instytucjami publicznymi dzięki współpracy PCCP z Ambasadą RP, PAIH i lokalnymi izbami."),
       ("Framework support","Wsparcie w przepisach","Get support in navigating regulatory and investment frameworks in both countries.","Uzyskaj wsparcie w poruszaniu się po ramach regulacyjnych i inwestycyjnych w obu krajach.")],
 who=[("Investors","Inwestorzy","Looking at opportunities in the Philippines or in Poland.","Szukający okazji na Filipinach lub w Polsce."),
      ("Companies","Firmy","Seeking partners or investors for projects between the two countries.","Szukające partnerów lub inwestorów do projektów między oboma krajami."),
      ("Public institutions","Instytucje publiczne","Ready to present opportunities to Polish or Philippine business.","Gotowe przedstawić możliwości polskiemu lub filipińskiemu biznesowi.")])
TP['networking-partnerships'] = dict(
 intro=("Your next partner may be one conversation away. PCCP connects Polish and Filipino entrepreneurs, investors, and institutions.",
        "Twój kolejny partner może być o jedną rozmowę stąd. PCCP łączy polskich i filipińskich przedsiębiorców, inwestorów oraz instytucje."),
 lead=("A network built for business between Poland and the Philippines.", "Sieć stworzona dla biznesu między Polską a Filipinami."),
 body=[("Partnerships grow from trust, and trust grows from meeting people. PCCP facilitates networking and B2B meetings between Polish and Filipino companies and institutions, from business forums to community gatherings.",
        "Partnerstwa rodzą się z zaufania, a zaufanie ze spotkań z ludźmi. PCCP ułatwia networking i spotkania B2B między polskimi i filipińskimi firmami oraz instytucjami, od forów biznesowych po spotkania społeczności."),
       ("As a member, you join a growing community of professionals and businesses committed to building stronger Polish-Philippine relations.",
        "Jako członek dołączasz do rosnącej społeczności profesjonalistów i firm zaangażowanych w budowanie silniejszych relacji polsko-filipińskich.")],
 help=[("An exclusive network","Ekskluzywna sieć","Access an exclusive business network and direct introductions to potential partners.","Uzyskaj dostęp do ekskluzywnej sieci biznesowej i bezpośrednich kontaktów z potencjalnymi partnerami."),
       ("B2B meetings","Spotkania B2B","Meet the right companies through PCCP's networking and B2B meetings.","Poznawaj właściwe firmy podczas spotkań networkingowych i B2B organizowanych przez PCCP."),
       ("Events and forums","Wydarzenia i fora","Receive invitations to events, forums, and trade missions.","Otrzymuj zaproszenia na wydarzenia, fora i misje handlowe."),
       ("Visibility","Widoczność","Have your company promoted on PCCP's platforms and media channels.","Promuj swoją firmę na platformach i w kanałach medialnych PCCP.")],
 who=[("Entrepreneurs","Przedsiębiorcy","Building business between Poland and the Philippines.","Budujący biznes między Polską a Filipinami."),
      ("Professionals","Profesjonaliści","Working between the Polish and Philippine business communities.","Działający między polską a filipińską społecznością biznesową."),
      ("Institutions","Instytucje","Looking for business partners on either side.","Szukające partnerów biznesowych po obu stronach.")])

for slug, d in TP.items():
    _tput(f'intro.{slug}', *d['intro'])
    _tput(f'page.{slug}.lead', *d['lead'])
    for i,(en,pl) in enumerate(d['body']): _tput(f'page.{slug}.body.{i}', en, pl)
    for i,(te,tp,be,bp) in enumerate(d['help']): _tput(f'page.{slug}.help.{i}.title', te, tp); _tput(f'page.{slug}.help.{i}.body', be, bp)
    for i,(te,tp,be,bp) in enumerate(d['who']): _tput(f'page.{slug}.who.{i}.title', te, tp); _tput(f'page.{slug}.who.{i}.body', be, bp)
