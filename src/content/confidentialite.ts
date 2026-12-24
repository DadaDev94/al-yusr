import type { Locale } from "@/i18n/config";

/**
 * Politique de confidentialité : décrit ce que le site fait réellement des données
 * (formulaire, test de niveau, espace élève, cookies techniques). À relire par l'Institut
 * et à compléter si les pratiques changent (durées de conservation, nouveaux outils…).
 */
export type Section = { titre: string; paragraphes: string[] };
export type Politique = { titre: string; intro: string; maj: string; sections: Section[] };

export const politique: Record<Locale, Politique> = {
  fr: {
    titre: "Politique de confidentialité",
    intro:
      "L’Institut Islamique Al-Yusr ne collecte que les informations nécessaires à votre inscription et à votre suivi pédagogique. Cette page explique lesquelles, pourquoi, et comment exercer vos droits.",
    maj: "Mise à jour : décembre 2026",
    sections: [
      {
        titre: "Qui est responsable de vos données ?",
        paragraphes: [
          "L’Institut Islamique Al-Yusr, joignable sur WhatsApp au {whatsapp} et sur le site institut-alyusr.com.",
        ],
      },
      {
        titre: "Quelles données collectons-nous ?",
        paragraphes: [
          "Pré-inscription : prénom, nom, genre (les cohortes peuvent être organisées par genre), numéro WhatsApp, e-mail facultatif, pays et ville, formations et créneaux choisis, niveau de lecture déclaré et message éventuel.",
          "Test de niveau : votre enregistrement audio de lecture et vos réponses au questionnaire.",
          "Suivi pédagogique : votre cohorte, vos présences, la progression du programme, les appréciations de vos enseignants, ainsi que les devoirs et documents partagés avec votre cohorte.",
        ],
      },
      {
        titre: "Pourquoi ?",
        paragraphes: [
          "Pour organiser votre inscription, vous placer dans la cohorte adaptée à votre niveau, vous contacter sur WhatsApp au sujet de votre formation et assurer votre suivi. Nous le faisons avec votre accord, donné en cochant la case du formulaire, et pour assurer la formation à laquelle vous vous inscrivez.",
          "Vos données ne sont ni vendues, ni louées, ni utilisées pour de la publicité.",
        ],
      },
      {
        titre: "Qui y a accès ?",
        paragraphes: [
          "Seuls les membres de l’équipe de l’Institut, chacun avec son propre compte. Les enregistrements audio et les documents sont stockés dans des espaces privés et ne s’ouvrent que par des liens temporaires.",
          "Nos prestataires techniques hébergent le site et les données pour notre compte : Vercel (hébergement du site) et Supabase (base de données et fichiers). Lorsque vous nous écrivez, les échanges passent par WhatsApp.",
        ],
      },
      {
        titre: "Cookies",
        paragraphes: [
          "Le site n’utilise aucun cookie publicitaire ni outil de mesure d’audience. Il dépose seulement des cookies techniques : votre langue préférée et, si vous ouvrez votre lien personnel, la connexion à votre espace élève sur cet appareil.",
        ],
      },
      {
        titre: "Combien de temps ?",
        paragraphes: [
          "Vos données sont conservées le temps de votre inscription et de votre formation, puis supprimées ou anonymisées. Vous pouvez demander leur suppression à tout moment.",
        ],
      },
      {
        titre: "Vos droits",
        paragraphes: [
          "Vous pouvez accéder à vos données, les faire corriger ou supprimer, et retirer votre accord à tout moment, en nous écrivant sur WhatsApp. Au Sénégal, ces droits sont garantis par la loi n° 2008-12 du 25 janvier 2008 sur la protection des données à caractère personnel ; vous pouvez saisir la Commission de Protection des Données Personnelles (CDP). Si vous résidez dans l’Union européenne, le RGPD s’applique également.",
        ],
      },
    ],
  },
  en: {
    titre: "Privacy policy",
    intro:
      "Al-Yusr Islamic Institute only collects the information needed for your registration and your learning follow-up. This page explains what, why, and how to exercise your rights.",
    maj: "Last updated: December 2026",
    sections: [
      {
        titre: "Who is responsible for your data?",
        paragraphes: ["Al-Yusr Islamic Institute, reachable on WhatsApp at {whatsapp} and on institut-alyusr.com."],
      },
      {
        titre: "What data do we collect?",
        paragraphes: [
          "Pre-registration: first name, last name, gender (cohorts may be organised by gender), WhatsApp number, optional e-mail, country and city, chosen courses and time slots, declared reading level and any message.",
          "Level test: your reading audio recording and your answers to the questionnaire.",
          "Learning follow-up: your cohort, attendance, programme progress, your teachers’ feedback, and the homework and documents shared with your cohort.",
        ],
      },
      {
        titre: "Why?",
        paragraphes: [
          "To organise your registration, place you in the cohort that suits your level, contact you on WhatsApp about your course and follow your progress. We do so with your consent, given by ticking the box on the form, and to provide the course you sign up for.",
          "Your data is never sold, rented or used for advertising.",
        ],
      },
      {
        titre: "Who can access it?",
        paragraphes: [
          "Only members of the Institute’s team, each with their own account. Audio recordings and documents are stored privately and only open through temporary links.",
          "Our technical providers host the website and data on our behalf: Vercel (website hosting) and Supabase (database and files). When you write to us, messages go through WhatsApp.",
        ],
      },
      {
        titre: "Cookies",
        paragraphes: [
          "The site uses no advertising cookies and no audience measurement tools. It only sets technical cookies: your preferred language and, if you open your personal link, your sign-in to your student space on that device.",
        ],
      },
      {
        titre: "How long?",
        paragraphes: [
          "Your data is kept for the duration of your registration and course, then deleted or anonymised. You can ask for it to be deleted at any time.",
        ],
      },
      {
        titre: "Your rights",
        paragraphes: [
          "You can access your data, have it corrected or deleted, and withdraw your consent at any time by writing to us on WhatsApp. In Senegal, these rights are guaranteed by Law No. 2008-12 of 25 January 2008 on the protection of personal data; you may contact the Personal Data Protection Commission (CDP). If you live in the European Union, the GDPR also applies.",
        ],
      },
    ],
  },
  ar: {
    titre: "سياسة الخصوصية",
    intro: "لا يجمع معهد اليُسْر الإسلامي إلا المعلومات اللازمة لتسجيلك ومتابعتك التعليمية. توضّح هذه الصفحة ما هي، ولماذا، وكيف تمارس حقوقك.",
    maj: "آخر تحديث: ديسمبر 2026",
    sections: [
      { titre: "من المسؤول عن بياناتك؟", paragraphes: ["معهد اليُسْر الإسلامي، ويمكن التواصل معه عبر واتساب على الرقم {whatsapp} وعلى الموقع institut-alyusr.com."] },
      {
        titre: "ما البيانات التي نجمعها؟",
        paragraphes: [
          "التسجيل المسبق: الاسم واللقب، والجنس (قد تُنظَّم المجموعات حسب الجنس)، ورقم واتساب، والبريد الإلكتروني اختياريًا، والبلد والمدينة، والدورات والمواعيد المختارة، ومستوى القراءة المصرَّح به، وأي رسالة.",
          "اختبار المستوى: تسجيلك الصوتي للقراءة وإجاباتك عن الأسئلة.",
          "المتابعة التعليمية: مجموعتك، وحضورك، وتقدّمك في البرنامج، وملاحظات معلّميك، والواجبات والوثائق المشارَكة مع مجموعتك.",
        ],
      },
      {
        titre: "لماذا؟",
        paragraphes: [
          "لتنظيم تسجيلك، ووضعك في المجموعة المناسبة لمستواك، والتواصل معك عبر واتساب بشأن دورتك، ومتابعة تقدّمك. ونقوم بذلك بموافقتك التي تعطيها بتحديد خانة الاستمارة، ولتقديم الدورة التي سجّلت فيها.",
          "لا تُباع بياناتك ولا تؤجَّر ولا تُستعمل في الإعلانات.",
        ],
      },
      {
        titre: "من يطّلع عليها؟",
        paragraphes: [
          "أعضاء فريق المعهد فقط، ولكلّ منهم حسابه الخاص. تُحفظ التسجيلات الصوتية والوثائق في مساحات خاصة ولا تُفتح إلا بروابط مؤقتة.",
          "يستضيف مزوّدونا التقنيون الموقع والبيانات نيابةً عنّا: Vercel (استضافة الموقع) وSupabase (قاعدة البيانات والملفات). وعندما تراسلنا، تمرّ الرسائل عبر واتساب.",
        ],
      },
      {
        titre: "ملفات تعريف الارتباط",
        paragraphes: [
          "لا يستعمل الموقع أيّ ملفات تعريف ارتباط إعلانية ولا أدوات لقياس الجمهور. يضع فقط ملفات تقنية: لغتك المفضّلة، وإذا فتحت رابطك الشخصي، دخولك إلى فضاء الطالب على هذا الجهاز.",
        ],
      },
      {
        titre: "مدّة الحفظ",
        paragraphes: ["تُحفظ بياناتك طوال مدّة تسجيلك ودورتك، ثم تُحذف أو تُجعل مجهولة الهوية. ويمكنك طلب حذفها في أيّ وقت."],
      },
      {
        titre: "حقوقك",
        paragraphes: [
          "يمكنك الاطّلاع على بياناتك وتصحيحها أو حذفها، وسحب موافقتك في أيّ وقت، بمراسلتنا عبر واتساب. وفي السنغال تكفل هذه الحقوقَ القانونُ رقم 2008-12 المؤرّخ في 25 يناير 2008 المتعلّق بحماية البيانات ذات الطابع الشخصي، ويمكنك اللجوء إلى لجنة حماية البيانات الشخصية (CDP). وإذا كنت مقيمًا في الاتحاد الأوروبي فإن اللائحة العامة لحماية البيانات (RGPD) تنطبق أيضًا.",
        ],
      },
    ],
  },
};
