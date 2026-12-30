# Membership application form and payment screen copy (membership namespace, key form.*).
# Questions follow PCCP's Google Form; membership types and the single fee were set by the client on 2026-12-21.
FC = {}
def _f(k, en, pl): FC['form.' + k] = (en, pl)

_f('title', "Apply for membership", "Złóż wniosek o członkostwo")
_f('intro', "Thank you for your interest in joining the Polish Chamber of Commerce in the Philippines. The Chamber promotes and strengthens economic, trade, and investment ties between Poland and the Philippines. As a member, you become part of a network of entrepreneurs and professionals committed to building long-term business relations.",
   "Dziękujemy za zainteresowanie członkostwem w Polskiej Izbie Handlowej na Filipinach. Izba wspiera i rozwija powiązania gospodarcze, handlowe i inwestycyjne między Polską a Filipinami. Jako członek dołączasz do sieci przedsiębiorców i profesjonalistów, którzy budują długofalowe relacje biznesowe.")
_f('confidential', "All information is treated as confidential. The Board of the Chamber reviews every application in accordance with the Statutes.",
   "Wszystkie informacje są traktowane jako poufne. Zarząd Izby rozpatruje każdy wniosek zgodnie ze Statutem.")
_f('draftSaved', "Your answers are kept in this browser tab until you submit, so you can come back to them.",
   "Twoje odpowiedzi są przechowywane w tej karcie przeglądarki do czasu wysłania, więc możesz do nich wrócić.")
_f('required', "Fields marked with an asterisk are required.", "Pola oznaczone gwiazdką są wymagane.")
_f('optional', "Optional", "Opcjonalnie")
_f('stepOf', "Step {{n}} of {{total}}", "Krok {{n}} z {{total}}")
_f('steps.membership', "Membership", "Członkostwo")
_f('steps.details', "Your details", "Twoje dane")
_f('steps.motivation', "Your motivation", "Twoja motywacja")
_f('steps.review', "Review and submit", "Sprawdź i wyślij")
_f('steps.payment', "Payment", "Płatność")
_f('stepLede.membership', "Choose how you will join. Every membership has the same fee.", "Wybierz formę członkostwa. Każde członkostwo ma tę samą składkę.")
_f('stepLede.details', "Tell us who you are. We use these details to review your application and to contact you.", "Powiedz nam, kim jesteś. Używamy tych danych, aby rozpatrzyć wniosek i skontaktować się z Tobą.")
_f('stepLede.motivation', "Three short questions from the Chamber. A few sentences for each is enough.", "Trzy krótkie pytania od Izby. Wystarczy kilka zdań na każde.")
_f('stepLede.review', "Check your answers, confirm the statements below, and send your application.", "Sprawdź odpowiedzi, potwierdź poniższe oświadczenia i wyślij wniosek.")

_f('fee.label', "Membership fee", "Składka członkowska")
_f('fee.note', "One fee for every type of membership.", "Jedna składka dla każdego rodzaju członkostwa.")
_f('type.legend', "Type of membership", "Rodzaj członkostwa")
_f('type.corporate.name', "Corporate Member", "Członek korporacyjny")
_f('type.corporate.body', "For companies and organizations.", "Dla firm i organizacji.")
_f('type.individual.name', "Individual Member", "Członek indywidualny")
_f('type.individual.body', "For entrepreneurs and professionals.", "Dla przedsiębiorców i profesjonalistów.")
_f('type.institutional.name', "Institutional Partner", "Partner instytucjonalny")
_f('type.institutional.body', "For chambers, associations, and government bodies.", "Dla izb, stowarzyszeń i instytucji rządowych.")

_f('group.you', "About you", "O Tobie")
_f('group.org.corporate', "Your company", "Twoja firma")
_f('group.org.individual', "Your business", "Twoja działalność")
_f('group.org.institutional', "Your institution", "Twoja instytucja")
_f('fields.fullName', "Full name", "Imię i nazwisko")
_f('fields.email', "Email address", "Adres e-mail")
_f('fields.phone', "Business phone", "Telefon służbowy")
_f('fields.position', "Position or title", "Stanowisko")
_f('fields.organization', "Company or organization name", "Nazwa firmy lub organizacji")
_f('fields.organization_individual', "Company or business name", "Nazwa firmy lub działalności")
_f('fields.organization_institutional', "Name of the institution", "Nazwa instytucji")
_f('fields.registrationNumber', "Registration number", "Numer rejestrowy")
_f('hints.registrationNumber', "For example, your SEC registration number.", "Na przykład numer rejestracji SEC.")
_f('hints.registrationNumber_individual', "For example, your DTI business name registration, if you have one.", "Na przykład numer rejestracji działalności w DTI, jeśli go masz.")
_f('fields.tin', "Tax Identification Number (TIN)", "Numer identyfikacji podatkowej (TIN)")
_f('fields.industry', "Industry or sector", "Branża lub sektor")
_f('fields.industry_individual', "Industry or profession", "Branża lub zawód")
_f('fields.industry_institutional', "Field of activity", "Obszar działalności")
_f('fields.address', "Business address", "Adres firmy")
_f('fields.address_individual', "Address", "Adres")
_f('fields.address_institutional', "Address of the institution", "Adres instytucji")
_f('fields.website', "Website", "Strona internetowa")

_f('rep.legend', "Main contact person", "Główna osoba kontaktowa")
_f('rep.hint', "Only if someone other than you will be the Chamber's main contact.", "Tylko jeśli główną osobą kontaktową dla Izby będzie ktoś inny niż Ty.")
_f('fields.repName', "Full name", "Imię i nazwisko")
_f('fields.repPosition', "Position", "Stanowisko")
_f('fields.repEmail', "Email address", "Adres e-mail")
_f('fields.repPhone', "Phone number", "Numer telefonu")

_f('fields.connection', "What is your connection to Polish and Philippine trade, investment, or economic cooperation?",
   "Jaki jest Twój związek z polsko-filipińskim handlem, inwestycjami lub współpracą gospodarczą?")
_f('fields.expectations', "What do you expect from PCCP membership?", "Czego oczekujesz od członkostwa w PCCP?")
_f('hints.expectations', "For example networking, access to market information, or support in entering the market.",
   "Na przykład nawiązywania kontaktów, dostępu do informacji rynkowych lub wsparcia w wejściu na rynek.")
_f('fields.contribution', "How can you contribute to the Chamber and its mission?", "Jak możesz przyczynić się do rozwoju Izby i jej misji?")
_f('hints.contribution', "For example expertise, your network, or organizing events.", "Na przykład wiedzą ekspercką, swoją siecią kontaktów lub organizacją wydarzeń.")
_f('chars', "{{n}} of {{max}} characters", "{{n}} z {{max}} znaków")

_f('review.edit', "Edit", "Edytuj")
_f('review.empty', "Not provided", "Nie podano")
_f('review.confirm', "Confirmations", "Potwierdzenia")
_f('fields.feesCommitment', "I commit to paying the membership fees on time in accordance with the Statutes of the Chamber.",
   "Zobowiązuję się do terminowego opłacania składek członkowskich zgodnie ze Statutem Izby.")
_f('fields.declaration', "I declare that all information provided in this form is true and complete.",
   "Oświadczam, że wszystkie informacje podane w formularzu są prawdziwe i kompletne.")
_f('fields.privacyConsent', "I agree that PCCP processes the information in this form to review my application, as described in the",
   "Wyrażam zgodę na przetwarzanie przez PCCP informacji z tego formularza w celu rozpatrzenia mojego wniosku, zgodnie z")
_f('privacyLink', "Privacy Policy", "Polityką prywatności")

_f('next', "Continue", "Dalej")
_f('back', "Back", "Wstecz")
_f('submit', "Submit and continue to payment", "Wyślij i przejdź do płatności")
_f('sending', "Sending your application", "Wysyłanie wniosku")

_f('errors.required', "Please fill this in.", "Uzupełnij to pole.")
_f('errors.requiredCheck', "Please confirm this to continue.", "Potwierdź, aby kontynuować.")
_f('errors.requiredType', "Please choose a type of membership.", "Wybierz rodzaj członkostwa.")
_f('errors.email', "Enter an email address like name@company.com.", "Wpisz adres e-mail, np. imie@firma.com.")
_f('errors.phone', "Enter a phone number using digits, spaces and an optional +.", "Wpisz numer telefonu, używając cyfr, spacji i opcjonalnie znaku +.")
_f('errors.url', "Enter a website address like company.com.", "Wpisz adres strony, np. firma.com.")
_f('errors.date', "Enter the date of the transfer.", "Podaj datę przelewu.")
_f('errors.tooLong', "This is too long. Please shorten it.", "Ten tekst jest za długi. Skróć go.")
_f('errors.receiptMissing', "Upload your payment receipt.", "Prześlij potwierdzenie płatności.")
_f('errors.receiptType', "Upload a JPG, PNG, WebP or PDF file.", "Prześlij plik JPG, PNG, WebP lub PDF.")
_f('errors.receiptSize', "This file is larger than 10 MB. Upload a smaller photo or PDF.", "Ten plik ma ponad 10 MB. Prześlij mniejsze zdjęcie lub PDF.")
_f('errors.requiredChoice', "Please choose an answer.", "Wybierz odpowiedź.")
_f('errors.choice', "Please choose one of the answers listed.", "Wybierz jedną z podanych odpowiedzi.")
_f('errors.number', "Enter a number in the range shown.", "Wpisz liczbę z podanego zakresu.")
_f('errors.formChanged', "PCCP updated this form while you were filling it in. Reload the page to see the new questions; your answers are kept.", "PCCP zaktualizowała ten formularz w trakcie jego wypełniania. Odśwież stronę, aby zobaczyć nowe pytania; Twoje odpowiedzi zostaną zachowane.")
_f('errors.preview', "This is a preview. Applications are not sent from the form builder.", "To jest podgląd. Z kreatora formularza nie wysyła się wniosków.")
_f('choose', "Choose an answer", "Wybierz odpowiedź")
_f('previewNote', "Preview of your unpublished changes. Nothing you enter here is sent.", "Podgląd nieopublikowanych zmian. Nic, co tu wpiszesz, nie zostanie wysłane.")
_f('errors.summary_one', "Please correct 1 field below.", "Popraw 1 pole poniżej.")
_f('errors.summary_few', "Please correct {{count}} fields below.", "Popraw {{count}} pola poniżej.")
_f('errors.summary_many', "Please correct {{count}} fields below.", "Popraw {{count}} pól poniżej.")
_f('errors.summary_other', "Please correct {{count}} fields below.", "Popraw {{count}} pól poniżej.")
_f('errors.rateLimited', "We received several applications from your connection in the last hour. Please try again later, or email your application to PCCP.",
   "W ciągu ostatniej godziny otrzymaliśmy kilka wniosków z Twojego połączenia. Spróbuj ponownie później lub wyślij wniosek e-mailem do PCCP.")
_f('errors.unavailable', "Your application could not be sent right now. Your answers are still here: please try again in a few minutes, or email your application to PCCP.",
   "Nie udało się teraz wysłać wniosku. Twoje odpowiedzi są zachowane: spróbuj ponownie za kilka minut lub wyślij wniosek e-mailem do PCCP.")
_f('errors.network', "We could not reach the server. Check your connection and try again. Your answers are still here.",
   "Nie udało się połączyć z serwerem. Sprawdź połączenie i spróbuj ponownie. Twoje odpowiedzi są zachowane.")
_f('errors.payLink', "This payment link could not be opened. Check that you copied the whole link, or email PCCP with your reference.",
   "Nie udało się otworzyć tego linku do płatności. Sprawdź, czy skopiowano cały link, lub napisz do PCCP, podając numer referencyjny.")
_f('errors.forbidden', "This payment report could not be matched to your application. Please email PCCP with your reference.",
   "Nie udało się powiązać zgłoszenia płatności z Twoim wnioskiem. Napisz do PCCP, podając numer referencyjny.")

_f('pay.received', "Application saved", "Wniosek zapisany")
_f('pay.title', "Pay now, or whenever you are ready.", "Zapłać teraz lub w dogodnym momencie.")
_f('pay.lede', "Your application is saved with PCCP. Pay the membership fee by bank transfer to the Chamber's account below, now or later, and write your reference in the transfer details so PCCP can match the payment to your application.",
   "Twój wniosek jest zapisany w PCCP. Opłać składkę przelewem na poniższe konto Izby, teraz lub później, i wpisz numer referencyjny w tytule przelewu, aby PCCP mogła powiązać płatność z Twoim wnioskiem.")
_f('pay.paidBadge', "Membership fee received", "Składka otrzymana")
_f('pay.paidTitle', "Your membership fee is paid.", "Twoja składka członkowska jest opłacona.")
_f('pay.paidLede', "PCCP has confirmed your transfer. The Board reviews your application and the PCCP team contacts you by email.",
   "PCCP potwierdziła Twój przelew. Zarząd rozpatruje wniosek, a zespół PCCP skontaktuje się z Tobą e-mailem.")
_f('pay.opening', "Opening your application", "Otwieranie wniosku")
_f('pay.laterTitle', "Paying later?", "Zapłacisz później?")
_f('pay.laterBody', "Nothing more to do today. This device remembers your application, and your personal payment link brings you back to this page from any device, to see the account details and tell PCCP once you have paid.",
   "Na dziś to wszystko. To urządzenie zapamięta Twój wniosek, a osobisty link do płatności przywróci tę stronę na dowolnym urządzeniu: zobaczysz dane konta i zgłosisz PCCP wykonanie przelewu.")
_f('pay.linkLabel', "Your payment link", "Twój link do płatności")
_f('pay.linkPrivate', "Keep it private: anyone with the link can see your reference and report a payment for it.",
   "Zachowaj go dla siebie: każdy, kto ma ten link, zobaczy numer referencyjny i może zgłosić płatność.")
_f('pay.mailMe', "Email the link to me", "Wyślij mi link e-mailem")
_f('pay.mailSubject', "PCCP membership application {{ref}}: payment link", "Wniosek o członkostwo PCCP {{ref}}: link do płatności")
_f('pay.mailBody', "My PCCP membership application is saved under reference {{ref}}. Membership fee: {{fee}}, by bank transfer.\n\nPayment link (account details and payment report):\n{{link}}",
   "Mój wniosek o członkostwo w PCCP jest zapisany pod numerem {{ref}}. Składka członkowska: {{fee}}, przelewem.\n\nLink do płatności (dane konta i zgłoszenie płatności):\n{{link}}")
_f('pay.newApplication', "Start a new application", "Rozpocznij nowy wniosek")
_f('pay.reference', "Your reference", "Twój numer referencyjny")
_f('pay.referenceHint', "Use this as the transfer reference or message.", "Użyj go jako tytułu przelewu.")
_f('pay.amount', "Amount", "Kwota")
_f('pay.method', "Bank transfer", "Przelew bankowy")
_f('pay.accountName', "Account name", "Nazwa rachunku")
_f('pay.accountNumber', "Account number", "Numer rachunku")
_f('pay.bankName', "Bank", "Bank")
_f('pay.swift', "SWIFT code", "Kod SWIFT")
_f('pay.branch', "Branch", "Oddział")
_f('pay.international', "Paying from outside the Philippines? Use the SWIFT code, and make sure PCCP receives the full amount in Philippine pesos.",
   "Płacisz spoza Filipin? Użyj kodu SWIFT i upewnij się, że PCCP otrzyma pełną kwotę w pesos filipińskich.")
_f('pay.copy', "Copy", "Kopiuj")
_f('pay.copied', "Copied", "Skopiowano")
_f('pay.copyLabel', "Copy {{what}}", "Kopiuj: {{what}}")
_f('pay.print', "Print or save these details", "Wydrukuj lub zapisz dane")
_f('pay.emailed', "Keep this page or your reference: PCCP will also contact you at {{email}}.", "Zachowaj tę stronę lub numer referencyjny: PCCP skontaktuje się z Tobą także pod adresem {{email}}.")

_f('pay.report.title', "Already paid? Upload your receipt.", "Już zapłacono? Prześlij potwierdzenie.")
_f('pay.report.lede', "Once you have made the transfer, upload your payment receipt as confirmation of payment. It helps PCCP match your payment quickly.",
   "Po wykonaniu przelewu prześlij potwierdzenie płatności. Dzięki temu PCCP szybko powiąże płatność z wnioskiem.")
_f('pay.fields.paidOn', "Date of transfer", "Data przelewu")
_f('pay.fields.receipt', "Payment receipt", "Potwierdzenie płatności")
_f('pay.hints.receipt', "A photo, screenshot or PDF of your bank's transfer confirmation. JPG, PNG, WebP or PDF, up to 10 MB.",
   "Zdjęcie, zrzut ekranu lub PDF potwierdzenia przelewu z banku. JPG, PNG, WebP lub PDF, do 10 MB.")
_f('pay.receipt.choose', "Upload receipt", "Prześlij potwierdzenie")
_f('pay.receipt.drop', "Choose a file, or drag it here", "Wybierz plik lub przeciągnij go tutaj")
_f('pay.receipt.change', "Choose another file", "Wybierz inny plik")
_f('pay.receipt.remove', "Remove", "Usuń")
_f('pay.receipt.keep', "Keep the receipt already sent", "Zachowaj wysłane potwierdzenie")
_f('pay.fields.payerName', "Name on the paying account", "Nazwa rachunku, z którego wysłano przelew")
_f('pay.hints.payerName', "Only if it differs from the name on your application.", "Tylko jeśli różni się od nazwy we wniosku.")
_f('pay.report.submit', "Send payment receipt", "Wyślij potwierdzenie płatności")
_f('pay.report.sending', "Sending", "Wysyłanie")
_f('pay.report.done', "Thank you. Your payment receipt is recorded against {{ref}}. PCCP will confirm once the payment is received.",
   "Dziękujemy. Potwierdzenie płatności zostało zapisane dla wniosku {{ref}}. PCCP potwierdzi otrzymanie płatności.")
_f('pay.report.replace', "Upload a different receipt", "Prześlij inne potwierdzenie")
_f('pay.report.paidTitle', "Payment confirmed", "Płatność potwierdzona")
_f('pay.report.confirmed', "PCCP has received the membership fee for {{ref}}. Thank you.", "PCCP otrzymała składkę członkowską dla wniosku {{ref}}. Dziękujemy.")
_f('pay.later', "Not ready to pay now? Keep your reference and the account details; you can make the transfer later.",
   "Nie możesz zapłacić teraz? Zachowaj numer referencyjny i dane konta; przelew możesz wykonać później.")

_f('after.title', "What happens next", "Co dalej")
_f('after.0', "You transfer the membership fee with your reference.", "Przelewasz składkę członkowską, podając numer referencyjny.")
_f('after.1', "The Board of the Chamber reviews your application in accordance with the Statutes.", "Zarząd Izby rozpatruje Twój wniosek zgodnie ze Statutem.")
_f('after.2', "The PCCP team contacts you by email.", "Zespół PCCP kontaktuje się z Tobą e-mailem.")
_f('backToMembership', "Back to membership", "Wróć do członkostwa")

_f('nojs.sent', "Thank you. Your application has been sent.", "Dziękujemy. Twój wniosek został wysłany.")
_f('nojs.pay', "To complete it, transfer the membership fee to the account below and use your full name as the reference.",
   "Aby go dokończyć, przelej składkę członkowską na poniższe konto, podając w tytule swoje imię i nazwisko.")

_f('alt.title', "Prefer email?", "Wolisz e-mail?")
_f('alt.body', "You can also send your application to PCCP by email.", "Możesz też wysłać wniosek do PCCP e-mailem.")
