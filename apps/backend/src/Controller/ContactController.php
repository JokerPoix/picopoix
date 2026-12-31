<?php

namespace App\Controller;

use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\DependencyInjection\Attribute\AutowireServiceClosure;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Mime\Email;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;

final class ContactController
{
    private const MAILBOX = 'contact@picopoix.fr';
    private const SERVICES = [
        'audit' => 'Audit et conseil informatique',
        'materiel' => 'Matériel et maintenance',
        'developpement' => 'Développement web et logiciel',
        'automatisation' => 'IA et automatisation',
        'infrastructure' => 'Infrastructure et cloud',
        'securite' => 'Sécurité et sauvegardes',
        'donnees' => 'Mes données chez PicoPoix',
        'autre' => 'Autre demande',
    ];

    public function __construct(
        #[Autowire('%kernel.environment%')] private readonly string $environment,
        #[Autowire('%env(MAILER_DSN)%')] private readonly string $dsn,
        #[AutowireServiceClosure('mailer.mailer')] private readonly \Closure $mailer,
        #[Autowire(service: 'limiter.contact')] private readonly RateLimiterFactoryInterface $limiter,
    ) {
    }

    #[Route('/api/contact', methods: ['POST'])]
    public function __invoke(Request $request): JsonResponse
    {
        $origin = $request->headers->get('Origin');
        $local = 'prod' !== $this->environment && in_array($origin, ['http://localhost:3000', 'http://127.0.0.1:3000'], true);
        if ((!$local && 'https://picopoix.fr' !== $origin) || 'same-origin' !== $request->headers->get('Sec-Fetch-Site', 'same-origin')) {
            return $this->error(403);
        }
        if ('application/json' !== strtolower(trim(explode(';', $request->headers->get('Content-Type', ''))[0]))) {
            return $this->error(415);
        }
        if ($request->headers->get('Content-Length', 0) > 12288 || strlen($request->getContent()) > 12288) {
            return $this->error(413);
        }

        // En production, Caddy remplace X-Real-IP par l’adresse de la connexion entrante.
        $ip = 'prod' === $this->environment ? $request->headers->get('X-Real-IP') : $request->getClientIp();
        $limit = $this->limiter->create(hash('sha256', $ip ?? 'unknown'))->consume();
        if (!$limit->isAccepted()) {
            return $this->error(429);
        }

        $data = json_decode($request->getContent(), true, 3);
        if (!is_array($data) || array_diff(array_keys($data), ['service', 'name', 'email', 'message', 'website'])
            || '' !== ($data['website'] ?? '') || array_filter($data, 'is_string') !== $data) {
            return $this->error(400);
        }

        $label = self::SERVICES[$data['service'] ?? ''] ?? null;
        $name = $data['name'] ?? '';
        $email = $data['email'] ?? '';
        $message = str_replace(["\r\n", "\r"], "\n", $data['message'] ?? '');
        $errors = [];
        if (!$label) {
            $errors[] = 'service';
        }
        if ($this->tooLong($name, 100) || preg_match('/[\x00-\x1f\x7f]/', $name)) {
            $errors[] = 'name';
        }
        if (strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL) || preg_match('/[\s\x00-\x1f\x7f]/', $email)) {
            $errors[] = 'email';
        }
        if ($this->tooLong($message, 1000) || !preg_match('/[^\s\x{FEFF}]/u', $message) || str_contains($message, "\0")) {
            $errors[] = 'message';
        }
        if ($errors) {
            return $this->error(422, $errors);
        }

        if ('test' !== $this->environment && !str_starts_with($this->dsn, 'smtps://')) {
            return $this->error(503);
        }
        $body = "Motif : $label\n";
        if ('' !== trim($name)) {
            $body .= 'Nom : '.trim($name)."\n";
        }
        $body .= "E-mail : $email\n\n".trim($message);
        try {
            // Garder la boîte OVH comme expéditeur et diriger les réponses vers le prospect.
            $mail = (new Email())
                ->from(self::MAILBOX)
                ->to(self::MAILBOX)
                ->replyTo($email)
                ->subject('[PicoPoix] '.$label)
                ->text($body);
            ($this->mailer)()->send($mail);
        } catch (\Throwable) {
            return $this->error(503);
        }

        return new JsonResponse(['sent' => true], 200, ['Cache-Control' => 'no-store']);
    }

    private function tooLong(string $value, int $limit): bool
    {
        // maxlength et String.length comptent les unités UTF-16.
        return strlen(iconv('UTF-8', 'UTF-16LE', $value)) > 2 * $limit;
    }

    private function error(int $status, array $fields = []): JsonResponse
    {
        return new JsonResponse(['sent' => false, 'fields' => $fields], $status, ['Cache-Control' => 'no-store']);
    }
}
