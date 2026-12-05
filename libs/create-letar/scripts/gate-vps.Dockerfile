FROM ubuntu:24.04
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update \
    && apt-get install -y --no-install-recommends systemd-sysv sudo openssh-server iproute2 ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && useradd -m -s /bin/bash fixture \
    && printf '%s\n' 'fixture ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/fixture \
    && chmod 0440 /etc/sudoers.d/fixture \
    && install -d -o fixture -g fixture -m 0700 /home/fixture/.ssh \
    && printf 'PasswordAuthentication no\nPermitRootLogin no\n' > /etc/ssh/sshd_config.d/fixture.conf \
    && mkdir -p /etc/docker \
    && printf '%s\n' '{"iptables":false,"ip6tables":false,"bridge":"none","ip-forward":false,"ip-masq":false,"storage-driver":"vfs"}' > /etc/docker/daemon.json \
    && printf '[boot]\nsystemd=true\n' >/etc/wsl.conf \
    && systemctl enable ssh
CMD ["/sbin/init"]
