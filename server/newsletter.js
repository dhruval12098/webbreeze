import 'server-only';
import { esc, ownerEmail, sendMail, siteUrl } from './mail';

// The code comes after "#", so it is never sent to a server or a log.
const link = (action, token) => `${siteUrl()}/newsletter#${action}=${token}`;

export const sendConfirm = ({ email, token }) =>
  sendMail({
    to: email,
    subject: 'Please confirm your newsletter subscription - Breeze & Grains',
    html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333; line-height: 1.6;">
      <h2 style="color: #594B00;">One more step</h2>
      <p>Someone entered this email address for the Breeze & Grains newsletter. Please confirm that you would like to receive it.</p>
      <p><a href="${esc(link('confirm', token))}" style="display: inline-block; padding: 12px 24px; background: #594B00; color: #fff; text-decoration: none; border-radius: 8px;">Yes, subscribe me</a></p>
      <p>If this was not you, you can ignore this email. You will not receive the newsletter.</p>
    </div>
  `,
  });

export const sendWelcome = ({ email, token }) =>
  sendMail({
    to: email,
    subject: 'Welcome to Breeze & Grains Newsletter!',
    html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
      <div style="background-color: white; padding: 30px; border-radius: 10px; border: 1px solid #e0e0e0;">
        <h1 style="color: #594B00; text-align: center; margin-bottom: 20px;">Welcome to Our Newsletter!</h1>
        <p style="color: #333; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
          Dear Subscriber,
        </p>
        <p style="color: #333; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
          Thank you for subscribing to the Breeze & Grains newsletter! We're thrilled to have you join our community.
        </p>
        <p style="color: #333; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
          You'll now receive exclusive updates, special offers, and insights about our peaceful homestay by the backwaters of Kerala.
        </p>
        <p style="color: #333; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
          If you have any questions, feel free to reach out to us at any time.
        </p>
        <p style="color: #333; font-size: 16px; line-height: 1.6; margin-bottom: 30px;">
          Warm regards,<br>
          The Breeze & Grains Team
        </p>
        <p style="color: #666; font-size: 13px;">
          You can <a href="${esc(link('unsubscribe', token))}">unsubscribe</a> at any time.
        </p>
      </div>
    </div>
  `,
  });

export const notifyOwner = ({ email }) =>
  sendMail({
    to: ownerEmail(),
    subject: 'New Newsletter Subscriber - Breeze & Grains',
    html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
      <div style="background-color: white; padding: 30px; border-radius: 10px; border: 1px solid #e0e0e0;">
        <h1 style="color: #594B00; text-align: center; margin-bottom: 20px;">New Newsletter Subscriber</h1>
        <p style="color: #333; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
          Hello,
        </p>
        <p style="color: #333; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
          You have a new subscriber to your newsletter:
        </p>
        <p style="color: #333; font-size: 16px; line-height: 1.6; margin-bottom: 20px; background-color: #f0f8f0; padding: 10px; border-radius: 5px;">
          <strong>Email:</strong> ${esc(email)}
        </p>
        <p style="color: #333; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
          This person has joined your newsletter community. You may want to consider them for any special offers or updates.
        </p>
        <p style="color: #333; font-size: 16px; line-height: 1.6; margin-bottom: 30px;">
          Best regards,<br>
          Breeze & Grains Notification System
        </p>
      </div>
    </div>
  `,
  });
