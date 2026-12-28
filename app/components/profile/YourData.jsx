import Link from 'next/link';
import { BUSINESS } from '@/app/lib/site';
import styles from './profile.module.css';

const REQUESTS = [
  ['Ask for a copy', 'Copy of my data', 'Please send me a copy of the information you have about me.'],
  ['Ask us to delete my account', 'Delete my account', 'Please delete my account and the information you have about me.'],
];

// The requests promised in the privacy policy. They open an email to the owner; README.md says how to handle them.
export default function YourData() {
  return (
    <section className={styles.group}>
      <h2>Your data</h2>
      <div className={`${styles.box} ${styles.data}`}>
        <p>
          Our <Link href="/privacy">Privacy Policy</Link> says what we store and why. To get a copy, or to have your
          account deleted, write to {BUSINESS.email} from the email address of this account.
        </p>
        <div>
          {REQUESTS.map(([name, subject, body]) => (
            <a key={name} href={`mailto:${BUSINESS.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`} className={styles.button}>{name}</a>
          ))}
        </div>
      </div>
    </section>
  );
}
