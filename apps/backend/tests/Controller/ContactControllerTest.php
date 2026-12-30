<?php

namespace App\Tests\Controller;

use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\Mime\Email;
use Symfony\Component\Mailer\MailerInterface;
use Symfony\Component\Mailer\Exception\TransportException;

final class ContactControllerTest extends WebTestCase
{
    private const VALID = ['service' => 'audit', 'email' => 'visiteur@example.org', 'message' => 'Bonjour'];
    private const HEADERS = ['HTTP_ORIGIN' => 'https://picopoix.fr', 'HTTP_SEC_FETCH_SITE' => 'same-origin'];

    #[\PHPUnit\Framework\Attributes\TestWith(['securite', 'Sécurité et sauvegardes'])]
    #[\PHPUnit\Framework\Attributes\TestWith(['donnees', 'Mes données chez PicoPoix'])]
    public function testDeliveryUsesSubmittedChoice(string $service, string $label): void
    {
        $client = static::createClient();
        static::getContainer()->get('cache.rate_limiter')->clear();
        $client->jsonRequest('POST', '/api/contact', [
            'service' => $service,
            'name' => 'Camille',
            'message' => str_repeat('🌱', 500),
        ] + self::VALID, self::HEADERS + ['REMOTE_ADDR' => '192.0.2.10']);

        self::assertResponseIsSuccessful();
        self::assertJsonStringEqualsJsonString('{"sent":true}', $client->getResponse()->getContent());
        self::assertEmailCount(1);
        $email = self::getMailerMessage();
        self::assertInstanceOf(Email::class, $email);
        self::assertEmailHeaderSame($email, 'To', 'contact@picopoix.fr');
        self::assertEmailHeaderSame($email, 'From', 'contact@picopoix.fr');
        self::assertEmailHeaderSame($email, 'Reply-To', 'visiteur@example.org');
        self::assertSame('[PicoPoix] '.$label, $email->getSubject());
        self::assertEmailTextBodyContains($email, 'Camille');
        self::assertEmailTextBodyContains($email, 'visiteur@example.org');
        self::assertEmailTextBodyContains($email, str_repeat('🌱', 500));
        self::assertSame([], $email->getAttachments());
    }

    public function testTransportFailureRemainsPrivate(): void
    {
        $client = static::createClient();
        static::getContainer()->get('cache.rate_limiter')->clear();
        $mailer = $this->createMock(MailerInterface::class);
        $mailer->expects(self::once())->method('send')->willThrowException(new TransportException('Internal SMTP failure'));
        static::getContainer()->set('mailer.mailer', $mailer);
        $client->jsonRequest('POST', '/api/contact', self::VALID, self::HEADERS);
        self::assertResponseStatusCodeSame(503);
        self::assertJsonStringEqualsJsonString('{"sent":false,"fields":[]}', $client->getResponse()->getContent());
    }

    public static function invalid(): iterable
    {
        yield [['service' => 'inconnu'], 422];
        yield [['service' => ['audit']], 400];
        yield [['name' => str_repeat('a', 101)], 422];
        yield [['name' => "Camille\nAutre"], 422];
        yield [['email' => "a@example.org\r\nBcc: b@example.org"], 422];
        yield [['email' => 'a@b'], 422];
        yield [['message' => " \t\n\u{00a0}"], 422];
        yield [['message' => str_repeat('🌱', 501)], 422];
        yield [['website' => 'example.org'], 400];
        yield [['to' => 'a@example.org'], 400];
        yield [['message' => str_repeat('x', 13000)], 413];
    }

    #[DataProvider('invalid')]
    public function testInvalid(array $input, int $status): void
    {
        $client = static::createClient();
        static::getContainer()->get('cache.rate_limiter')->clear();
        $client->jsonRequest('POST', '/api/contact', $input + self::VALID, self::HEADERS);
        self::assertResponseStatusCodeSame($status);
        self::assertEmailCount(0);
    }

    public function testOriginAndRateLimit(): void
    {
        $client = static::createClient();
        static::getContainer()->get('cache.rate_limiter')->clear();
        $client->jsonRequest('POST', '/api/contact', self::VALID, ['HTTP_ORIGIN' => 'https://example.org']);
        self::assertResponseStatusCodeSame(403);
        for ($i = 0; $i < 6; ++$i) {
            $client->jsonRequest('POST', '/api/contact', [], self::HEADERS + ['REMOTE_ADDR' => '192.0.2.99']);
            self::assertResponseStatusCodeSame(5 === $i ? 429 : 422);
        }
        self::assertEmailCount(0);
    }
}
