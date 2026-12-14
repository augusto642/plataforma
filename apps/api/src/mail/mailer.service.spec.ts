import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailerService } from './mailer.service';

jest.mock('nodemailer', () => ({
  createTransport: jest.fn().mockReturnValue({
    sendMail: jest.fn().mockResolvedValue({}),
  }),
}));

describe('MailerService logging', () => {
  it('does not log the recipient in development notifications', async () => {
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    const mailer = new MailerService(new ConfigService({
      NODE_ENV: 'test',
      MAILER_PROVIDER: 'log',
    }));

    await mailer.sendVerificationCode('student@example.test', 'Student', '123456');
    await mailer.sendTrackReady('student@example.test', 'Student', 'Track');

    expect(log).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(log.mock.calls)).not.toContain('student@example.test');
    log.mockRestore();
  });

  it('does not log the recipient in production SMTP notifications', async () => {
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    const mailer = new MailerService(new ConfigService({
      NODE_ENV: 'production',
      MAILER_PROVIDER: 'smtp',
      SMTP_HOST: 'smtp.example.test',
      SMTP_USER: 'user',
      SMTP_PASS: 'password',
      SMTP_FROM: 'sender@example.test',
    }));

    await mailer.sendVerificationCode('student@example.test', 'Student', '123456');
    await mailer.sendTrackReady('student@example.test', 'Student', 'Track');

    expect(log).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(log.mock.calls)).not.toContain('student@example.test');
    expect(JSON.stringify(log.mock.calls)).not.toContain('123456');
    log.mockRestore();
  });
});
