# Vulnerable vsftpd 2.3.4 with backdoor - Educational Purpose Only
FROM python:3.9-slim

LABEL maintainer="Security Lab"
LABEL description="Vulnerable vsftpd 2.3.4 with backdoor CVE-2011-2523"

# Install dependencies and tools
RUN apt-get update && \
    apt-get install -y \
    netcat-traditional \
    net-tools \
    procps && \
    rm -rf /var/lib/apt/lists/*

# Create FTP directories and user
RUN mkdir -p /var/ftp /usr/share/empty && \
    useradd -d /var/ftp -s /bin/false ftp && \
    chown ftp:ftp /var/ftp

# Install vulnerable vsftpd 2.3.4 from package
# Using a simulated vulnerable binary for educational purposes
WORKDIR /tmp

# Create the vulnerable vsftpd simulator
# This simulates the backdoor behavior for educational purposes
COPY vsftpd_sim.py /usr/local/sbin/vsftpd_sim
RUN chmod +x /usr/local/sbin/vsftpd_sim

# Expose ports
EXPOSE 21 6200

# Start the vulnerable FTP service
CMD ["/usr/local/sbin/vsftpd_sim"]
